// Правила графіка тренера: спільні для форм (браузер) і серверних дій.
// Без "use server" і без бази — тому покривається unit-тестами.
import { z } from "zod";
import { toMinutes } from "./slots";

export const DURATION_OPTIONS = [30, 45, 60, 75, 90, 105, 120] as const;
export const STEP_OPTIONS = [15, 30, 60] as const;
export const MAX_INTERVALS_PER_DAY = 4;

export const WEEKDAYS = [
  { day: 1, label: "Понеділок", short: "Пн" },
  { day: 2, label: "Вівторок", short: "Вт" },
  { day: 3, label: "Середа", short: "Ср" },
  { day: 4, label: "Четвер", short: "Чт" },
  { day: 5, label: "П'ятниця", short: "Пт" },
  { day: 6, label: "Субота", short: "Сб" },
  { day: 7, label: "Неділя", short: "Нд" },
] as const;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/; // "09:00"

export type Interval = { weekday: number; startTime: string; endTime: string };

// Перевірка проміжків одного тренера: початок раніше кінця, без перетинів у межах дня,
// не більше MAX_INTERVALS_PER_DAY на день. Повертає текст помилки або null.
export function validateIntervals(intervals: Interval[]): string | null {
  for (const { day, label } of WEEKDAYS) {
    const dayIntervals = intervals
      .filter((i) => i.weekday === day)
      .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

    if (dayIntervals.length > MAX_INTERVALS_PER_DAY) {
      return `${label}: не більше ${MAX_INTERVALS_PER_DAY} проміжків на день`;
    }
    for (let i = 0; i < dayIntervals.length; i++) {
      const current = dayIntervals[i];
      if (toMinutes(current.startTime) >= toMinutes(current.endTime)) {
        return `${label}: початок має бути раніше за кінець`;
      }
      const next = dayIntervals[i + 1];
      if (next && toMinutes(next.startTime) < toMinutes(current.endTime)) {
        return `${label}: проміжки ${current.startTime}–${current.endTime} і ${next.startTime}–${next.endTime} перетинаються`;
      }
    }
  }
  return null;
}

export const intervalsSchema = z
  .array(
    z.object({
      weekday: z.number().int().min(1).max(7),
      startTime: z.string().regex(TIME, "Некоректний час"),
      endTime: z.string().regex(TIME, "Некоректний час"),
    }),
  )
  .min(1, "Додайте хоча б один робочий проміжок")
  .superRefine((intervals, ctx) => {
    const error = validateIntervals(intervals);
    if (error) ctx.addIssue({ code: "custom", message: error });
  });

export const durationSchema = z.coerce
  .number()
  .refine((n) => (DURATION_OPTIONS as readonly number[]).includes(n), "Оберіть тривалість зі списку");

export const stepSchema = z.coerce
  .number()
  .refine((n) => (STEP_OPTIONS as readonly number[]).includes(n), "Оберіть крок зі списку");

// "1 год 30 хв", "45 хв", "2 год"
export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} хв`;
  return m === 0 ? `${h} год` : `${h} год ${m} хв`;
}
