"use client";

import { useActionState } from "react";
import { updateClientNote, type NoteState } from "@/lib/actions/trainer-bookings";

const initialState: NoteState = { status: "idle", message: "" };

// Нотатка тренера про клієнта — видно лише тренеру
export function ClientNoteForm({ slug, clientId, note }: { slug: string; clientId: string; note: string | null }) {
  const [state, formAction, pending] = useActionState(updateClientNote, initialState);

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="clientId" value={clientId} />
      <label htmlFor="note" className="block text-sm font-medium">
        Нотатка про клієнта <span className="font-normal text-zinc-500">(бачите лише ви)</span>
      </label>
      <textarea
        id="note"
        name="note"
        rows={3}
        maxLength={500}
        defaultValue={note ?? ""}
        placeholder="Цілі, травми, побажання…"
        className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:border-zinc-700"
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg border border-zinc-300 px-4 py-1.5 text-sm transition hover:border-emerald-500 disabled:opacity-60 dark:border-zinc-700"
        >
          {pending ? "Зберігаємо…" : "Зберегти нотатку"}
        </button>
        <p aria-live="polite" className={`text-sm ${state.status === "error" ? "text-red-600" : "text-emerald-600"}`}>
          {state.status !== "idle" && state.message}
        </p>
      </div>
    </form>
  );
}
