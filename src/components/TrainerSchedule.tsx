import type { TrainerBooking } from "@/lib/trainer-dashboard";
import { dateKeyInTimezone, formatDayLabel, todayInTimezone } from "@/lib/time";
import { TrainerBookingRow } from "./TrainerBookingRow";

type TrainerScheduleProps = {
  bookings: TrainerBooking[];
  timezone: string;
  slug: string;
};

// Розклад, згрупований по днях у часовому поясі тренера
export function TrainerSchedule({ bookings, timezone, slug }: TrainerScheduleProps) {
  const today = todayInTimezone(timezone);

  // Map зберігає порядок додавання, а записи вже відсортовані за часом
  const byDay = new Map<string, TrainerBooking[]>();
  for (const booking of bookings) {
    const key = dateKeyInTimezone(booking.startsAt, timezone);
    byDay.set(key, [...(byDay.get(key) ?? []), booking]);
  }

  return (
    <div className="space-y-6">
      {[...byDay].map(([day, dayBookings]) => (
        <section key={day}>
          <h3 className="mb-1 flex items-baseline gap-2 font-semibold capitalize">
            {formatDayLabel(day, today)}
            <span className="text-sm font-normal text-zinc-500">· тренувань: {dayBookings.length}</span>
          </h3>
          <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 px-4 dark:divide-zinc-800 dark:border-zinc-800">
            {dayBookings.map((booking) => (
              <TrainerBookingRow key={booking.id} booking={booking} timezone={timezone} slug={slug} show="time" withActions />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
