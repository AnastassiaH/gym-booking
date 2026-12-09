// Вільний час тренера. Використовується і на сторінці запису, і в Server Actions,
// щоб правила були однакові скрізь.
import { and, eq, gte, lt, ne } from "drizzle-orm";
import { db } from "@/db";
import { bookings, workingHours, type TrainerProfile } from "@/db/schema";
import { buildFreeSlots } from "./slots";
import { addDays, todayInTimezone, zonedDateTime } from "./time";

export const BOOKING_DAYS_AHEAD = 7;

type Options = {
  // При перенесенні власний запис клієнта не має "займати" слот
  excludeBookingId?: string;
};

export async function getTrainerFreeSlots(trainer: TrainerProfile, options: Options = {}) {
  const today = todayInTimezone(trainer.timezone);
  const rangeStart = zonedDateTime(today, "00:00", trainer.timezone);
  const rangeEnd = zonedDateTime(addDays(today, BOOKING_DAYS_AHEAD), "00:00", trainer.timezone);

  const [hours, busy] = await Promise.all([
    db.select().from(workingHours).where(eq(workingHours.trainerId, trainer.id)),
    // Лише активні записи в межах діапазону — скасовані слот не займають
    db
      .select({ startsAt: bookings.startsAt, endsAt: bookings.endsAt })
      .from(bookings)
      .where(
        and(
          eq(bookings.trainerId, trainer.id),
          eq(bookings.status, "booked"),
          gte(bookings.startsAt, rangeStart),
          lt(bookings.startsAt, rangeEnd),
          options.excludeBookingId ? ne(bookings.id, options.excludeBookingId) : undefined,
        ),
      ),
  ]);

  return buildFreeSlots({
    today,
    days: BOOKING_DAYS_AHEAD,
    durationMinutes: trainer.slotDurationMinutes,
    workingHours: hours,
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
