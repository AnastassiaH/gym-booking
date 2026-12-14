// Тижневий розклад тренера: чиста функція, яка розкладає записи, робочі години,
// перерви й вихідні по днях. Нічого не читає з бази — покрита unit-тестами.
import { isDayOff, isoWeekday, toMinutes } from "./slots";
import { addDays, DEFAULT_TIMEZONE } from "./time";

type WorkingHour = { weekday: number; startTime: string; endTime: string };
type TimeOffPeriod = { startDate: string; endDate: string; note: string | null };
type Interval = { start: number; end: number }; // хвилини від початку доби

export type WeekBooking = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  clientId: string;
  clientName: string;
};

export type WeekDay = {
  date: string; // "YYYY-MM-DD"
  isToday: boolean;
  isPast: boolean;
  dayOff: { note: string | null } | null; // вихідний або відпустка
  work: Interval[]; // робочі проміжки (між ними — перерви)
  free: Interval[]; // вільний час, куди ще можна записатися
  bookings: (WeekBooking & Interval)[];
};

// Понеділок того тижня, в який потрапляє дата
export const weekStartOf = (date: string) => addDays(date, 1 - isoWeekday(date));

// Хвилини від початку доби для моменту в часовому поясі тренера
export function minutesInTimezone(date: Date, timeZone = DEFAULT_TIMEZONE) {
  const time = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(
    date,
  );
  return toMinutes(time);
}

// Робочий проміжок мінус зайняті → вільні шматки
function subtract(interval: Interval, busy: Interval[]): Interval[] {
  let pieces = [interval];
  for (const b of busy) {
    pieces = pieces.flatMap((p) => {
      if (b.end <= p.start || b.start >= p.end) return [p];
      const left = { start: p.start, end: Math.max(p.start, b.start) };
      const right = { start: Math.min(p.end, b.end), end: p.end };
      return [left, right].filter((x) => x.end > x.start);
    });
  }
  return pieces;
}

export function buildWeek(params: {
  weekStart: string; // понеділок
  today: string;
  nowMinutes: number; // поточний час у поясі тренера (для "сьогодні")
  minFreeMinutes: number; // вільні шматки, коротші за тренування, не показуємо
  workingHours: WorkingHour[];
  timeOff: TimeOffPeriod[];
  bookings: WeekBooking[];
  timeZone: string;
}): WeekDay[] {
  const { weekStart, today, nowMinutes, minFreeMinutes, workingHours, timeOff, bookings, timeZone } = params;

  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i);
    const isPast = date < today;
    const period = timeOff.find((p) => p.startDate <= date && date <= p.endDate);
    const dayOff = isDayOff(date, timeOff) ? { note: period?.note ?? null } : null;

    const work = dayOff
      ? []
      : workingHours
          .filter((h) => h.weekday === isoWeekday(date))
          .map((h) => ({ start: toMinutes(h.startTime), end: toMinutes(h.endTime) }))
          .sort((a, b) => a.start - b.start);

    const dayBookings = bookings
      .filter((b) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(b.startsAt) === date)
      .map((b) => {
        const start = minutesInTimezone(b.startsAt, timeZone);
        const length = Math.round((b.endsAt.getTime() - b.startsAt.getTime()) / 60_000);
        return { ...b, start, end: Math.min(start + length, 24 * 60) };
      })
      .sort((a, b) => a.start - b.start);

    // Вільне: лише майбутній час — минулі дні без вільного, сьогодні — від "зараз"
    const notBefore = isPast ? Infinity : date === today ? nowMinutes : 0;
    const free = work
      .flatMap((w) => subtract({ start: Math.max(w.start, notBefore), end: w.end }, dayBookings))
      .filter((f) => f.end - f.start >= minFreeMinutes);

    return { date, isToday: date === today, isPast, dayOff, work, free, bookings: dayBookings };
  });
}

// Межі сітки по вертикалі: від найранішого до найпізнішого (робота чи запис), по цілих годинах
export function weekRange(days: WeekDay[]) {
  const starts = days.flatMap((d) => [...d.work.map((w) => w.start), ...d.bookings.map((b) => b.start)]);
  const ends = days.flatMap((d) => [...d.work.map((w) => w.end), ...d.bookings.map((b) => b.end)]);
  if (starts.length === 0) return { start: 9 * 60, end: 18 * 60 };
  return {
    start: Math.floor(Math.min(...starts) / 60) * 60,
    end: Math.ceil(Math.max(...ends) / 60) * 60,
  };
}
