// Вільний час тренера. Використовується і на сторінці запису, і в Server Actions,
// щоб правила були однакові скрізь.
import { and, eq, gt, gte, lt, lte, ne } from "drizzle-orm";
import { db } from "@/db";
import { bookings, timeOff, trainerClients, workingHours, type TrainerProfile } from "@/db/schema";
import { buildFreeSlots } from "./slots";
import { addDays, todayInTimezone, zonedDateTime } from "./time";

export const BOOKING_DAYS_AHEAD = 7;

type Options = {
  // При перенесенні власний запис клієнта не має "займати" слот
  excludeBookingId?: string;
  // Тривалість тренування; за замовчуванням — як у тренера
  durationMinutes?: number;
};

// Тривалість тренувань конкретного клієнта: індивідуальна або тренерова за замовчуванням
export async function getClientDuration(trainer: TrainerProfile, clientId: string) {
  const [row] = await db
    .select({ minutes: trainerClients.sessionDurationMinutes })
    .from(trainerClients)
    .where(and(eq(trainerClients.trainerId, trainer.id), eq(trainerClients.clientId, clientId)));
  return row?.minutes ?? trainer.slotDurationMinutes;
}

export async function getTrainerFreeSlots(trainer: TrainerProfile, options: Options = {}) {
  const today = todayInTimezone(trainer.timezone);
  const lastDay = addDays(today, BOOKING_DAYS_AHEAD - 1);
  const rangeStart = zonedDateTime(today, "00:00", trainer.timezone);
  const rangeEnd = zonedDateTime(addDays(today, BOOKING_DAYS_AHEAD), "00:00", trainer.timezone);

  const [hours, daysOff, busy] = await Promise.all([
    db.select().from(workingHours).where(eq(workingHours.trainerId, trainer.id)),
    // Вихідні/відпустки, що зачіпають найближчі дні
    db
      .select({ startDate: timeOff.startDate, endDate: timeOff.endDate })
      .from(timeOff)
      .where(and(eq(timeOff.trainerId, trainer.id), gte(timeOff.endDate, today), lte(timeOff.startDate, lastDay))),
    // Активні записи, що перетинаються з діапазоном — скасовані час не займають
    db
      .select({ startsAt: bookings.startsAt, endsAt: bookings.endsAt })
      .from(bookings)
      .where(
        and(
          eq(bookings.trainerId, trainer.id),
          eq(bookings.status, "booked"),
          gt(bookings.endsAt, rangeStart),
          lt(bookings.startsAt, rangeEnd),
          options.excludeBookingId ? ne(bookings.id, options.excludeBookingId) : undefined,
        ),
      ),
  ]);

  return buildFreeSlots({
    today,
    days: BOOKING_DAYS_AHEAD,
    durationMinutes: options.durationMinutes ?? trainer.slotDurationMinutes,
    stepMinutes: trainer.slotStepMinutes,
    workingHours: hours,
    timeOff: daysOff,
    busy,
    timeZone: trainer.timezone,
  });
}

// Чи вільний конкретний час (перевірка на сервері перед записом/перенесенням)
export async function isSlotAvailable(trainer: TrainerProfile, startsAt: Date, options: Options = {}) {
  const days = await getTrainerFreeSlots(trainer, options);
  const iso = startsAt.toISOString();
  return days.some((day) => day.slots.some((slot) => slot.startsAt === iso));
}
