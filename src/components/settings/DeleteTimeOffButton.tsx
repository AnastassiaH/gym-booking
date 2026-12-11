"use client";

import { useActionState } from "react";
import { deleteTimeOff, type SettingsState } from "@/lib/actions/trainer-settings";

const initialState: SettingsState = { status: "idle", message: "" };

export function DeleteTimeOffButton({ slug, id, label }: { slug: string; id: string; label: string }) {
  const [, formAction, pending] = useActionState(deleteTimeOff, initialState);

  return (
    <form action={formAction}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Відкрити запис: ${label}`}
        className="rounded-lg px-2 py-1 text-sm text-zinc-500 transition hover:text-red-600 disabled:opacity-60"
      >
        {pending ? "…" : "Видалити"}
      </button>
    </form>
  );
}
