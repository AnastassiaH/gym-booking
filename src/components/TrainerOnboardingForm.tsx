"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createTrainerProfile, type OnboardingState } from "@/lib/actions/trainer";

const WEEKDAYS = [
  { day: 1, label: "Понеділок" },
  { day: 2, label: "Вівторок" },
  { day: 3, label: "Середа" },
  { day: 4, label: "Четвер" },
  { day: 5, label: "П'ятниця" },
  { day: 6, label: "Субота" },
  { day: 7, label: "Неділя" },
];

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-emerald-500 dark:border-zinc-700";

const initialState: OnboardingState = { error: null };

export function TrainerOnboardingForm() {
  // useActionState: викликає Server Action і зберігає те, що він повернув
  // (тут — текст помилки), а pending показує, що запит ще виконується
  const [state, formAction, pending] = useActionState(createTrainerProfile, initialState);
  const [slug, setSlug] = useState("");

  return (
    <form action={formAction} className="space-y-6">
      <label className="block space-y-1">
        <span className="text-sm font-medium">Адреса вашої сторінки</span>
        <div className="flex items-center gap-1">
          <span className="text-sm text-zinc-500">/t/</span>
          <input
            name="slug"
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            placeholder="anastasiia"
            className={inputClass}
          />
        </div>
        <span className="text-xs text-zinc-500">Латинські літери, цифри та дефіс. Це посилання ви надсилатимете клієнтам.</span>
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium">Спеціалізація</span>
        <input name="specialization" placeholder="Функціональний тренінг" className={inputClass} />
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium">Тривалість одного тренування</span>
        {/* appearance-none прибирає системну стрілку, а свою ставимо з відступом */}
        <div className="relative">
          <select name="slotDurationMinutes" defaultValue="60" className={`${inputClass} appearance-none pr-10`}>
            {[30, 45, 60, 90, 120].map((m) => (
              <option key={m} value={m}>
                {m} хв
              </option>
            ))}
          </select>
          <svg
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
      </label>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Робочі дні та години</legend>
        {WEEKDAYS.map(({ day, label }) => (
          <div key={day} className="flex flex-wrap items-center gap-3">
            <label className="flex w-32 items-center gap-2">
              <input type="checkbox" name={`day-${day}`} defaultChecked={day <= 5} />
              <span className="text-sm">{label}</span>
            </label>
            <input type="time" name={`start-${day}`} defaultValue="09:00" className="rounded-lg border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
            <span className="text-zinc-500">–</span>
            <input type="time" name={`end-${day}`} defaultValue="18:00" className="rounded-lg border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          </div>
        ))}
      </fieldset>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button
          type="submit"
          disabled={pending}
          className="flex-1 rounded-lg bg-emerald-600 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {pending ? "Зберігаємо…" : "Створити профіль тренера"}
        </button>
        {/* Передумали — нічого не зберігається, роль лишається "клієнт" */}
        <Link
          href="/"
          className="rounded-lg border border-zinc-300 px-4 py-2 text-center text-sm leading-6 transition hover:border-zinc-400 dark:border-zinc-700"
        >
          Скасувати
        </Link>
      </div>
    </form>
  );
}
