// Розрахунок вільних слотів. Це "чиста" функція: отримує дані й повертає
// результат, нічого не читає з бази. Таку зручно покривати unit-тестами.
import { addDays, zonedDateTime } from "./time";

type WorkingHour = { weekday: number; startTime: string; endTime: string };
type BusyInterval = { startsAt: Date; endsAt: Date };
type TimeOffPeriod = { startDate: string; endDate: string }; // "YYYY-MM-DD", обидві дати включно

export type Slot = { startsAt: string; time: string }; // ISO-рядок + "09:00"
export type DaySlots = { date: string; slots: Slot[] };

// "09:00" або "09:00:00" (так PostgreSQL повертає тип time) → хвилини від початку доби
export const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
export const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

// День тижня для дати "YYYY-MM-DD": 1 = понеділок ... 7 = неділя
export const isoWeekday = (date: string) => {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
};

// Чи потрапляє дата у вихідний/відпустку. Рядки "YYYY-MM-DD" можна порівнювати як текст.
export const isDayOff = (date: string, timeOff: TimeOffPeriod[]) =>
  timeOff.some((period) => period.startDate <= date && date <= period.endDate);

export function buildFreeSlots(params: {
  today: string; // "YYYY-MM-DD" у часовому поясі тренера
  days: number;
  durationMinutes: number; // тривалість тренування (може бути індивідуальною для клієнта)
  stepMinutes?: number; // крок, з яким можна починати; за замовчуванням = тривалості
  workingHours: WorkingHour[]; // на один день може бути кілька проміжків (перерва між ними)
  timeOff?: TimeOffPeriod[];
  busy: BusyInterval[];
  timeZone: string;
  now?: Date;
}): DaySlots[] {
  const {
    today,
    days,
    durationMinutes,
    stepMinutes = durationMinutes,
    workingHours,
    timeOff = [],
    busy,
    timeZone,
    now = new Date(),
  } = params;
  const result: DaySlots[] = [];

  for (let i = 0; i < days; i++) {
    const date = addDays(today, i);
    if (isDayOff(date, timeOff)) continue; // вихідний або відпустка

    const intervals = workingHours
      .filter((h) => h.weekday === isoWeekday(date))
      .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));
    if (intervals.length === 0) continue; // неробочий день тижня

    const slots: Slot[] = [];
    for (const interval of intervals) {
      const start = toMinutes(interval.startTime);
      const end = toMinutes(interval.endTime);

      // Початки йдуть з кроком stepMinutes, а тренування має повністю вміститися в проміжок
      for (let m = start; m + durationMinutes <= end; m += stepMinutes) {
        const time = toTime(m);
        const slotStart = zonedDateTime(date, time, timeZone);
        const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60_000);

        if (slotStart <= now) continue; // минулий час
        // Зайнятий, якщо перетинається з будь-яким активним записом
        const overlaps = busy.some((b) => slotStart < b.endsAt && b.startsAt < slotEnd);
        if (overlaps) continue;

        slots.push({ startsAt: slotStart.toISOString(), time });
      }
    }

    result.push({ date, slots });
  }

  return result;
}
