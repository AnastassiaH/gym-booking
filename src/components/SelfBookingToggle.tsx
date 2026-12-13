"use client";

import { useActionState } from "react";
import { setSelfBooking, type ClientFormState } from "@/lib/actions/trainer-clients";

const initialState: ClientFormState = { status: "idle", message: "" };

// Галочка «Може записуватися сам». Зберігається одразу при зміні.
export function SelfBookingToggle({ slug, clientId, enabled }: { slug: string; clientId: string; enabled: boolean }) {
  const [state, formAction, pending] = useActionState(setSelfBooking, initialState);

  return (
    <form action={formAction} className="space-y-1">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="clientId" value={clientId} />
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          name="selfBooking"
          defaultChecked={enabled}
          disabled={pending}
          // Відправляємо форму одразу, без окремої кнопки «Зберегти»
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          className="mt-1 size-4 accent-emerald-600"
        />
        <span>
          <span className="block text-sm font-medium">Може записуватися сам</span>
          <span className="block text-xs text-zinc-500">
            Якщо вимкнути, клієнт не зможе сам записатися чи перенести тренування — лише скасувати. Записуєте ви.
          </span>
        </span>
      </label>
      <p aria-live="polite" className={`text-sm ${state.status === "error" ? "text-red-600" : "text-emerald-600"}`}>
        {state.status !== "idle" && state.message}
      </p>
    </form>
  );
}
