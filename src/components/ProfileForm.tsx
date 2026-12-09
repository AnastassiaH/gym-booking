"use client";

import { useActionState } from "react";
import { updateProfile, type ProfileState } from "@/lib/actions/profile";

const initialState: ProfileState = { status: "idle", message: "" };

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-emerald-500 dark:border-zinc-700";

export function ProfileForm({ name, phone }: { name: string; phone: string | null }) {
  const [state, formAction, pending] = useActionState(updateProfile, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="name" className="mb-1 block text-sm font-medium">
          Ім’я
        </label>
        <input id="name" name="name" defaultValue={name} required minLength={2} maxLength={60} autoComplete="name" className={inputClass} />
      </div>

      <div>
        <label htmlFor="phone" className="mb-1 block text-sm font-medium">
          Телефон <span className="font-normal text-zinc-500">(необов’язково)</span>
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={phone ?? ""}
          placeholder="+380 67 123 45 67"
          autoComplete="tel"
          className={inputClass}
        />
        <p className="mt-1 text-xs text-zinc-500">Його бачитимуть лише ваші тренери.</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {pending ? "Зберігаємо…" : "Зберегти"}
        </button>
        <p aria-live="polite" className={`text-sm ${state.status === "error" ? "text-red-600" : "text-emerald-600"}`}>
          {state.status !== "idle" && state.message}
        </p>
      </div>
    </form>
  );
}
