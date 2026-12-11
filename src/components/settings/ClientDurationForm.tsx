"use client";

import { useActionState } from "react";
import { setClientDuration, type SettingsState } from "@/lib/actions/trainer-settings";
import { DURATION_OPTIONS, formatDuration } from "@/lib/schedule";
import { Select } from "../Select";
import { FormMessage } from "./FormMessage";

const initialState: SettingsState = { status: "idle", message: "" };

type ClientDurationFormProps = {
  slug: string;
  clientId: string;
  current: number | null; // індивідуальна тривалість або null
  trainerDefault: number;
};

// Тривалість тренувань саме цього клієнта
export function ClientDurationForm({ slug, clientId, current, trainerDefault }: ClientDurationFormProps) {
  const [state, formAction, pending] = useActionState(setClientDuration, initialState);

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="clientId" value={clientId} />
      <label className="block min-w-56 flex-1 space-y-1 sm:flex-none">
        <span className="text-sm font-medium">Тривалість тренувань</span>
        <Select name="minutes" defaultValue={current ?? ""}>
          <option value="">Як за замовчуванням ({formatDuration(trainerDefault)})</option>
          {DURATION_OPTIONS.map((m) => (
            <option key={m} value={m}>
              {formatDuration(m)}
            </option>
          ))}
        </Select>
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? "Зберігаємо…" : "Зберегти"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}
