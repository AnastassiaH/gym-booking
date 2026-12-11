"use client";

import { useActionState } from "react";
import { addTimeOff, type SettingsState } from "@/lib/actions/trainer-settings";
import { FormMessage } from "./FormMessage";

const initialState: SettingsState = { status: "idle", message: "" };
const input =
  "w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:border-zinc-700";

// Закрити запис на день або період (відпустка, лікарняний, свято)
export function TimeOffForm({ slug, today }: { slug: string; today: string }) {
  const [state, formAction, pending] = useActionState(addTimeOff, initialState);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="slug" value={slug} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-sm">З дати</span>
          <input type="date" name="startDate" required min={today} className={input} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm">
            По дату <span className="text-zinc-500">(для одного дня — порожньо)</span>
          </span>
          <input type="date" name="endDate" min={today} className={input} />
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-sm">
          Коментар <span className="text-zinc-500">(необов’язково)</span>
        </span>
        <input name="note" maxLength={100} placeholder="Відпустка" className={input} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:border-emerald-500 disabled:opacity-60 dark:border-zinc-700"
        >
          {pending ? "Зберігаємо…" : "Закрити запис на ці дні"}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
