"use server";

import { and, eq, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { bookings, trainerClients, users, type TrainerProfile } from "@/db/schema";
import type { BookingState } from "@/lib/actions/booking";
import { getClientDuration, isSlotAvailable } from "@/lib/availability";
import { isSlotTakenError } from "@/lib/db-errors";
import { buttonEmail, escapeHtml, sendEmail } from "@/lib/email";
import { getSiteUrl } from "@/lib/site-url";
import { sendTelegramMessage } from "@/lib/telegram";
import { findActivePackageId } from "@/lib/packages";
import { formatDateTime, todayInTimezone } from "@/lib/time";
import { findEditableTrainer } from "@/lib/trainer-access";

// Майбутній активний запис САМЕ цього тренера (разом з контактами клієнта для листа)
async function findTrainerUpcomingBooking(trainer: TrainerProfile, bookingId: string) {
  const [row] = await db
    .select({ booking: bookings, clientName: users.name, clientEmail: users.email, clientChatId: users.telegramChatId })
    .from(bookings)
    .innerJoin(users, eq(users.id, bookings.clientId))
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.trainerId, trainer.id), // чужий запис не знайдеться
        eq(bookings.status, "booked"),
        gte(bookings.startsAt, new Date()),
      ),
    );
  return row ?? null;
}

// Telegram (або лист, якщо Telegram недоступний) клієнту про зміну, яку зробив тренер. Надсилаємо після відповіді (after), щоб не чекати
async function notifyClient(to: { name: string; email: string; chatId: string | null }, subject: string, intro: string) {
  const myUrl = `${await getSiteUrl()}/my`; // headers() можна читати лише до after()
  after(async () => {
    // Спершу Telegram. Лист — лише якщо бот не підключений або повідомлення не дійшло
    if (to.chatId && (await sendTelegramMessage(to.chatId, `${intro}\n\n<a href="${myUrl}">Мої тренування</a>`))) return;
    await sendEmail({
      to: to.email,
      subject,
      ...buttonEmail({
        name: to.name,
        intro,
        button: "Мої тренування",
        url: myUrl,
        outro: "Якщо маєте запитання — напишіть своєму тренеру.",
      }),
    });
  });
}

function revalidateBookingPages(slug: string) {
  revalidatePath(`/dashboard/${slug}`, "layout");
  revalidatePath("/my", "layout");
}

// Тренер скасовує тренування клієнта (з пакета не списується — як і при скасуванні клієнтом)
export async function trainerCancelBooking(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const slug = String(formData.get("slug") ?? "");
  const trainer = await findEditableTrainer(slug);
  if (!trainer) return { status: "error", message: "Немає доступу" };

  const row = await findTrainerUpcomingBooking(trainer, String(formData.get("bookingId") ?? ""));
  if (!row) return { status: "error", message: "Запис не знайдено або він уже минув" };

  await db.update(bookings).set({ status: "cancelled" }).where(eq(bookings.id, row.booking.id));

  const when = formatDateTime(row.booking.startsAt, trainer.timezone);
  await notifyClient(
    { name: row.clientName, email: row.clientEmail, chatId: row.clientChatId },
    "Тренування скасовано — Gym Booking",
    `Ваш тренер скасував тренування <b>${escapeHtml(when)}</b>. З пакета воно не списується — можна записатися на інший час.`,
  );

  revalidateBookingPages(slug);
  return { status: "success", message: "Тренування скасовано, клієнта повідомимо" };
}

// Тренер переносить тренування клієнта на інший вільний час (тривалість зберігається)
export async function trainerRescheduleBooking(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const slug = String(formData.get("slug") ?? "");
  const trainer = await findEditableTrainer(slug);
  if (!trainer) return { status: "error", message: "Немає доступу" };

  const row = await findTrainerUpcomingBooking(trainer, String(formData.get("bookingId") ?? ""));
  if (!row) return { status: "error", message: "Запис не знайдено або він уже минув" };

  const startsAt = new Date(String(formData.get("startsAt") ?? ""));
  if (Number.isNaN(startsAt.getTime())) return { status: "error", message: "Некоректний час" };

  const durationMs = row.booking.endsAt.getTime() - row.booking.startsAt.getTime();
  const options = { excludeBookingId: row.booking.id, durationMinutes: Math.round(durationMs / 60_000) };
  if (!(await isSlotAvailable(trainer, startsAt, options))) {
    return { status: "error", message: "Цей час уже недоступний. Оберіть інший" };
  }

  try {
    await db
      .update(bookings)
      .set({ startsAt, endsAt: new Date(startsAt.getTime() + durationMs), reminderSentAt: null })
      .where(eq(bookings.id, row.booking.id));
  } catch (error) {
    if (isSlotTakenError(error)) return { status: "error", message: "Цей час щойно зайняли. Оберіть інший" };
    throw error;
  }

  const from = formatDateTime(row.booking.startsAt, trainer.timezone);
  const to = formatDateTime(startsAt, trainer.timezone);
  await notifyClient(
    { name: row.clientName, email: row.clientEmail, chatId: row.clientChatId },
    "Тренування перенесено — Gym Booking",
    `Ваш тренер переніс тренування з <b>${escapeHtml(from)}</b> на <b>${escapeHtml(to)}</b>.`,
  );

  revalidateBookingPages(slug);
  redirect(`/dashboard/${slug}?moved=1`); // redirect кидає виняток — тому поза try/catch
}

export type NoteState = { status: "idle" | "success" | "error"; message: string };

const noteSchema = z.string().trim().max(500, "Нотатка задовга (до 500 символів)");

// Нотатка тренера про клієнта (цілі, травми тощо). Бачить лише тренер.
export async function updateClientNote(_prev: NoteState, formData: FormData): Promise<NoteState> {
  const slug = String(formData.get("slug") ?? "");
  const trainer = await findEditableTrainer(slug);
  if (!trainer) return { status: "error", message: "Немає доступу" };

  const parsed = noteSchema.safeParse(formData.get("note") ?? "");
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const clientId = String(formData.get("clientId") ?? "");
  const updated = await db
    .update(trainerClients)
    .set({ note: parsed.data || null })
    .where(and(eq(trainerClients.trainerId, trainer.id), eq(trainerClients.clientId, clientId)))
    .returning({ id: trainerClients.id });
  if (updated.length === 0) return { status: "error", message: "Це не ваш клієнт" };

  revalidatePath(`/dashboard/${slug}`, "layout");
  return { status: "success", message: "Збережено" };
}

// Тренер сам записує свого клієнта (зокрема клієнта без акаунта, який домовляється в Telegram)
export async function trainerBookForClient(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const slug = String(formData.get("slug") ?? "");
  const trainer = await findEditableTrainer(slug);
  if (!trainer) return { status: "error", message: "Немає доступу" };

  // Лише СВІЙ клієнт
  const clientId = String(formData.get("clientId") ?? "");
  const [client] = await db
    .select({ name: users.name, email: users.email, chatId: users.telegramChatId })
    .from(trainerClients)
    .innerJoin(users, eq(users.id, trainerClients.clientId))
    .where(and(eq(trainerClients.trainerId, trainer.id), eq(trainerClients.clientId, clientId)));
  if (!client) return { status: "error", message: "Це не ваш клієнт" };

  const startsAt = new Date(String(formData.get("startsAt") ?? ""));
  if (Number.isNaN(startsAt.getTime())) return { status: "error", message: "Некоректний час" };

  const durationMinutes = await getClientDuration(trainer, clientId);
  if (!(await isSlotAvailable(trainer, startsAt, { durationMinutes }))) {
    return { status: "error", message: "Цей час уже недоступний. Оберіть інший" };
  }

  const packageId = await findActivePackageId(trainer.id, clientId, todayInTimezone(trainer.timezone));
  try {
    await db.insert(bookings).values({
      trainerId: trainer.id,
      clientId,
      packageId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + durationMinutes * 60_000),
    });
  } catch (error) {
    if (isSlotTakenError(error)) return { status: "error", message: "Цей час щойно зайняли. Оберіть інший" };
    throw error;
  }

  // Клієнт з акаунтом отримає Telegram або лист; клієнту без акаунта sendEmail нічого не шле
  await notifyClient(
    client,
    "Вас записано на тренування — Gym Booking",
    `Тренер записав вас на тренування <b>${escapeHtml(formatDateTime(startsAt, trainer.timezone))}</b>.`,
  );

  revalidateBookingPages(slug);
  redirect(`/dashboard/${slug}/clients/${clientId}?booked=1`);
}