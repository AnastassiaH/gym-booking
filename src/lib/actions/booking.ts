"use server";

import { and, count, eq, gte, isNull, lt, or } from "drizzle-orm";
import { db } from "@/db";
import { bookings, packages, trainerClients, trainerProfiles, workingHours } from "@/db/schema";
import { BOOKING_DAYS_AHEAD } from "@/lib/data";
import { getSession } from "@/lib/session";
import { buildFreeSlots } from "@/lib/slots";
import { addDays, formatDateTime, todayInTimezone, zonedDateTime } from "@/lib/time";

export type BookingState = { status: "idle" | "success" | "error"; message: string };

// Код помилки PostgreSQL "порушено унікальність" (спрацював унікальний індекс)
const UNIQUE_VIOLATION = "23505";
function isUniqueViolation(error: unknown) {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === UNIQUE_VIOLATION || e?.cause?.code === UNIQUE_VIOLATION;
}

export async function bookSlot(_prev: BookingState, formData: FormData): Promise<BookingState> {
  // 1. Хто записується? Записуватися можуть лише клієнти
  const session = await getSession();
  if (!session) return { status: "error", message: "Увійдіть, щоб записатися" };
  if (session.user.role !== "client") {
    return { status: "error", message: "Записуватися можуть лише клієнти" };
  }
  const clientId = session.user.id;

  // 2. Тренер і бажаний час
  const slug = String(formData.get("slug") ?? "");
  const startsAt = new Date(String(formData.get("startsAt") ?? ""));
  if (Number.isNaN(startsAt.getTime())) return { status: "error", message: "Некоректний час" };

  const [trainer] = await db.select().from(trainerProfiles).where(eq(trainerProfiles.slug, slug));
  if (!trainer) return { status: "error", message: "Тренера не знайдено" };

  // 3. Перевіряємо на СЕРВЕРІ, що цей слот справді існує і вільний.
  //    Дані з форми можна підробити, тому довіряти браузеру не можна.
  const today = todayInTimezone(trainer.timezone);
  const rangeStart = zonedDateTime(today, "00:00", trainer.timezone);
  const rangeEnd = zonedDateTime(addDays(today, BOOKING_DAYS_AHEAD), "00:00", trainer.timezone);

  const [hours, busy] = await Promise.all([
    db.select().from(workingHours).where(eq(workingHours.trainerId, trainer.id)),
    db
      .select({ startsAt: bookings.startsAt, endsAt: bookings.endsAt })
      .from(bookings)
      .where(
        and(
          eq(bookings.trainerId, trainer.id),
          eq(bookings.status, "booked"),
          gte(bookings.startsAt, rangeStart),
          lt(bookings.startsAt, rangeEnd),
        ),
      ),
  ]);

  const isFree = buildFreeSlots({
    today,
    days: BOOKING_DAYS_AHEAD,
    durationMinutes: trainer.slotDurationMinutes,
    workingHours: hours,
    busy,
    timeZone: trainer.timezone,
  }).some((day) => day.slots.some((s) => s.startsAt === startsAt.toISOString()));

  if (!isFree) return { status: "error", message: "Цей час уже недоступний. Оберіть інший" };

  // 4. Активний пакет клієнта в цього тренера (якщо є) — з нього спишеться тренування
  const activePackages = await db
    .select({ id: packages.id, total: packages.totalSessions, used: count(bookings.id) })
    .from(packages)
    .leftJoin(bookings, and(eq(bookings.packageId, packages.id), eq(bookings.status, "booked")))
    .where(
      and(
        eq(packages.trainerId, trainer.id),
        eq(packages.clientId, clientId),
        or(isNull(packages.validUntil), gte(packages.validUntil, today)),
      ),
    )
    .groupBy(packages.id);
  const packageId = activePackages.find((p) => p.used < p.total)?.id ?? null;

  // 5. Зберігаємо запис
  try {
    // Клієнт стає клієнтом цього тренера (якщо ще не був)
    await db.insert(trainerClients).values({ trainerId: trainer.id, clientId }).onConflictDoNothing();
    await db.insert(bookings).values({
      trainerId: trainer.id,
      clientId,
      packageId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + trainer.slotDurationMinutes * 60_000),
    });
  } catch (error) {
    // Race condition: між перевіркою і записом хтось устиг зайняти цей слот.
    // Унікальний індекс у базі не дав створити другий запис.
    if (isUniqueViolation(error)) {
      return { status: "error", message: "Цей час щойно зайняли. Оберіть інший" };
    }
    throw error;
  }

  return {
    status: "success",
    message: `Ви записані на ${formatDateTime(startsAt, trainer.timezone)}${packageId ? " (з вашого пакета)" : ""}`,
  };
}
