"use client";

import { useActionState, useState } from "react";
import { updateTrainerSettings, type SettingsState } from "@/lib/actions/trainer-settings";
import { DURATION_OPTIONS, formatDuration, MAX_INTERVALS_PER_DAY, STEP_OPTIONS, WEEKDAYS, type Interval } from "@/lib/schedule";
import { toMinutes, toTime } from "@/lib/slots";
import { Select } from "../Select";
import { FormMessage } from "./FormMessage";
import { TimeSelect } from "./TimeSelect";

type Range = { startTime: string; endTime: string };
type Week = Record<number, Range[]>;

type ScheduleFormProps = {
  slug: string;
  specialization: string | null;
  slotDurationMinutes: number;
  slotStepMinutes: number;
  isPublic: boolean;
  intervals: Interval[];
};

const initialState: SettingsState = { status: "idle", message: "" };

// Проміжки зберігаємо по днях тижня — так зручніше редагувати
function toWeek(intervals: Interval[]): Week {
  const week: Week = {};
  for (const { day } of WEEKDAYS) {
    week[day] = intervals
      .filter((i) => i.weekday === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map(({ startTime, endTime }) => ({ startTime, endTime }));
  }
  return week;
}

export function ScheduleForm(props: ScheduleFormProps) {
  const [state, formAction, pending] = useActionState(updateTrainerSettings, initialState);
  const [week, setWeek] = useState<Week>(() => toWeek(props.intervals));

  // Новий проміжок: через годину після останнього (як перерва) або 09:00–18:00 для порожнього дня
  function addRange(day: number) {
    setWeek((prev) => {
      const last = prev[day].at(-1);
      let next: Range = { startTime: "09:00", endTime: "18:00" };
      if (last) {
        const start = Math.min(toMinutes(last.endTime) + 60, 22 * 60);
        next = { startTime: toTime(start), endTime: toTime(Math.min(start + 180, 23 * 60 + 45)) };
      }
      return { ...prev, [day]: [...prev[day], next] };
    });
  }

  function updateRange(day: number, index: number, patch: Partial<Range>) {
    setWeek((prev) => ({
      ...prev,
      [day]: prev[day].map((range, i) => (i === index ? { ...range, ...patch } : range)),
    }));
  }

  function removeRange(day: number, index: number) {
    setWeek((prev) => ({ ...prev, [day]: prev[day].filter((_, i) => i !== index) }));
  }

  // На сервер графік іде одним JSON-рядком у прихованому полі
  const schedule = JSON.stringify(
    WEEKDAYS.flatMap(({ day }) => week[day].map((range) => ({ weekday: day, ...range }))),
  );

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="slug" value={props.slug} />
      <input type="hidden" name="schedule" value={schedule} />

      <label className="block space-y-1">
        <span className="text-sm font-medium">Спеціалізація</span>
        <input
          name="specialization"
          defaultValue={props.specialization ?? ""}
          placeholder="Функціональний тренінг"
          className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-emerald-500 dark:border-zinc-700"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Тривалість за замовчуванням</span>
          <Select name="slotDurationMinutes" defaultValue={props.slotDurationMinutes}>
            {DURATION_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {formatDuration(m)}
              </option>
            ))}
          </Select>
          <span className="block text-xs text-zinc-500">Окремому клієнту можна задати іншу на його сторінці.</span>
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Крок запису</span>
          <Select name="slotStepMinutes" defaultValue={props.slotStepMinutes}>
            {STEP_OPTIONS.map((m) => (
              <option key={m} value={m}>
                кожні {m} хв
              </option>
            ))}
          </Select>
          <span className="block text-xs text-zinc-500">З яким інтервалом клієнти можуть починати тренування.</span>
        </label>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-zinc-300 p-4 dark:border-zinc-700">
        <input
          type="checkbox"
          name="isPublic"
          defaultChecked={props.isPublic}
          className="mt-1 size-4 accent-emerald-600"
        />
        <span>
          <span className="block text-sm font-medium">Показувати мене в каталозі «Знайти тренера»</span>
          <span className="block text-xs text-zinc-500">
            Нові клієнти зможуть знайти вас і записатися без посилання. Ваші нинішні клієнти бачать вас у будь-якому разі.
          </span>
        </span>
      </label>

      <fieldset>
        <legend className="mb-1 text-sm font-medium">Робочі дні та години</legend>
        <p className="mb-3 text-xs text-zinc-500">
          Щоб зробити перерву, додайте кілька проміжків за день. Наявні записи клієнтів не зміняться.
        </p>
        <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-300 px-4 dark:divide-zinc-800 dark:border-zinc-700">
          {WEEKDAYS.map(({ day, label }) => {
            const ranges = week[day];
            return (
              <li key={day} className="flex flex-wrap items-start gap-x-4 gap-y-2 py-3">
                <span className="w-24 pt-1 text-sm font-medium">{label}</span>
                <div className="flex flex-1 flex-col gap-2">
                  {ranges.length === 0 && <span className="pt-1 text-sm text-zinc-500">Вихідний</span>}
                  {ranges.map((range, index) => (
                    <div key={index} className="flex flex-wrap items-center gap-2">
                      <TimeSelect
                        aria-label={`${label}, початок проміжку ${index + 1}`}
                        value={range.startTime}
                        onChange={(startTime) => updateRange(day, index, { startTime })}
                      />
                      <span className="text-zinc-500">–</span>
                      <TimeSelect
                        aria-label={`${label}, кінець проміжку ${index + 1}`}
                        value={range.endTime}
                        onChange={(endTime) => updateRange(day, index, { endTime })}
                      />
                      <button
                        type="button"
                        onClick={() => removeRange(day, index)}
                        aria-label={`${label}: видалити проміжок ${range.startTime}–${range.endTime}`}
                        className="rounded-lg px-2 py-1 text-zinc-500 transition hover:text-red-600"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
                {ranges.length < MAX_INTERVALS_PER_DAY && (
                  <button
                    type="button"
                    onClick={() => addRange(day)}
                    className="rounded-lg px-2 py-1 text-sm text-emerald-600 transition hover:bg-emerald-50 dark:hover:bg-emerald-950"
                  >
                    + {ranges.length === 0 ? "Додати час" : "Проміжок"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {pending ? "Зберігаємо…" : "Зберегти"}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
