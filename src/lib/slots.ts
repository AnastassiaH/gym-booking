// Розрахунок вільних слотів. Це "чиста" функція: отримує дані й повертає
// результат, нічого не читає з бази. Таку зручно покривати unit-тестами.
import { addDays, zonedDateTime } from "./time";

type WorkingHour = { weekday: number; startTime: string; endTime: string };
type BusyInterval = { startsAt: Date; endsAt: Date };

export type Slot = { startsAt: string; time: string }; // ISO-рядок + "09:00"
export type DaySlots = { date: string; slots: Slot[] };

const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

// День тижня для дати "YYYY-MM-DD": 1 = понеділок ... 7 = неділя
export const isoWeekday = (date: string) => {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
};

export function buildFreeSlots(params: {
  today: string; // "YYYY-MM-DD" у часовому поясі тренера
  days: number;
  durationMinutes: number;
  workingHours: WorkingHour[];
  busy: BusyInterval[];
  timeZone: string;
  now?: Date;
}): DaySlots[] {
  const { today, days, durationMinutes, workingHours, busy, timeZone, now = new Date() } = params;
  const result: DaySlots[] = [];

  for (let i = 0; i < days; i++) {
    const date = addDays(today, i);
    const hours = workingHours.find((h) => h.weekday === isoWeekday(date));
    if (!hours) continue; // вихідний

    const slots: Slot[] = [];
    const start = toMinutes(hours.startTime);
    const end = toMinutes(hours.endTime);

    // Слоти йдуть один за одним із кроком у тривалість тренування
    for (let m = start; m + durationMinutes <= end; m += durationMinutes) {
      const time = toTime(m);
      const slotStart = zonedDateTime(date, time, timeZone);
      const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60_000);

      if (slotStart <= now) continue; // минулий час
      // Зайнятий, якщо перетинається з будь-яким активним записом
      const overlaps = busy.some((b) => slotStart < b.endsAt && b.startsAt < slotEnd);
      if (overlaps) continue;

      slots.push({ startsAt: slotStart.toISOString(), time });
    }

    result.push({ date, slots });
  }

  return result;
}
