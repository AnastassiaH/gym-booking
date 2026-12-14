"use client";

import { useActionState } from "react";
import type { PaymentStatus } from "@/db/schema";
import { changePaymentStatus, type PackageState } from "@/lib/actions/packages";
import { canTransition, type PaymentAction } from "@/lib/payment";

const initialState: PackageState = { status: "idle", message: "" };

const BUTTONS: { action: PaymentAction; label: string; primary?: boolean }[] = [
  { action: "confirm", label: "Підтвердити оплату", primary: true },
  { action: "reject", label: "Оплати немає" },
  { action: "revoke", label: "Скасувати оплату" },
];

// Кнопки тренера: показуємо лише переходи, дозволені з поточного статусу
export function TrainerPaymentActions({ slug, packageId, status }: { slug: string; packageId: string; status: PaymentStatus }) {
  const [state, formAction, pending] = useActionState(changePaymentStatus, initialState);
  const available = BUTTONS.filter((b) => canTransition(b.action, status, "trainer"));

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="packageId" value={packageId} />
      {available.map((b) => (
        <button
          key={b.action}
          type="submit"
          name="action"
          value={b.action}
          disabled={pending}
          className={
            b.primary
              ? "rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
              : "rounded-lg px-2 py-1 text-xs text-zinc-500 transition hover:text-red-600 disabled:opacity-60"
          }
        >
          {b.label}
        </button>
      ))}
      {state.status === "error" && <span className="text-xs text-red-600">{state.message}</span>}
    </form>
  );
}
