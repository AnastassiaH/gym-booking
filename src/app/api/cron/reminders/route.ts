// Нагадування клієнтам про завтрашні тренування в Telegram.
// Vercel Cron викликає цей маршрут раз на день (розклад — у vercel.json) і додає заголовок
// Authorization: Bearer <CRON_SECRET>. Без нього маршрут не спрацює — сторонні не зможуть запустити розсилку.
import { and, eq, gte, isNotNull, isNull, lt } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { bookings, trainerProfiles, users } from "@/db/schema";
import { escapeHtml } from "@/lib/email";
import { sendTelegramMessage } from "@/lib/telegram";
import { addDays, DEFAULT_TIMEZONE, formatTime, todayInTimezone, zonedDateTime } from "@/lib/time";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  // "Завтра" за Києвом: від 00:00 до 00:00 наступного дня
  const tomorrow = addDays(todayInTimezone(DEFAULT_TIMEZONE), 1);
  const from = zonedDateTime(tomorrow, "00:00", DEFAULT_TIMEZONE);
  const to = zonedDateTime(addDays(tomorrow, 1), "00:00", DEFAULT_TIMEZONE);

  const client = alias(users, "client");
  const trainer = alias(users, "trainer");
  const rows = await db
    .select({
      id: bookings.id,
      startsAt: bookings.startsAt,
      chatId: client.telegramChatId,
      trainerName: trainer.name,
      timezone: trainerProfiles.timezone,
    })
    .from(bookings)
    .innerJoin(client, eq(client.id, bookings.clientId))
    .innerJoin(trainerProfiles, eq(trainerProfiles.id, bookings.trainerId))
    .innerJoin(trainer, eq(trainer.id, trainerProfiles.userId))
    .where(
      and(
        eq(bookings.status, "booked"),
        gte(bookings.startsAt, from),
        lt(bookings.startsAt, to),
        isNull(bookings.reminderSentAt), // ще не нагадували
        isNotNull(client.telegramChatId), // клієнт підключив Telegram
      ),
    );

  let sent = 0;
  for (const row of rows) {
    const ok = await sendTelegramMessage(
      row.chatId!,
      `⏰ Нагадування: завтра о <b>${formatTime(row.startsAt, row.timezone)}</b> тренування з тренером <b>${escapeHtml(row.trainerName)}</b>.`,
    );
    // Позначаємо лише успішні — неуспішні спробуємо при наступному запуску
    if (ok) {
      await db.update(bookings).set({ reminderSentAt: new Date() }).where(eq(bookings.id, row.id));
      sent++;
    }
  }

  return Response.json({ date: tomorrow, found: rows.length, sent });
}
