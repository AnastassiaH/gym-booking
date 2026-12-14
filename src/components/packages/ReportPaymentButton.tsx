"use client";

import { useActionState } from "react";
import { reportPayment, type PackageState } from "@/lib/actions/packages";

const initialState: PackageState = { status: "idle", message: "" };

// Клієнт: «Я оплатив(ла)»
export function ReportPaymentButton({ packageId }: { packageId: string }) {
  const [state, formAction, pending] = useActionState(reportPayment, initialState);

  return (
    <form action={formAction} className="mt-3 flex flex-wrap items-center gap-3">
      <input type="hidden" name="packageId" value={packageId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? "Надсилаємо…" : "Я оплатив(ла)"}
      </button>
      <p aria-live="polite" className={`text-sm ${state.status === "error" ? "text-red-600" : "text-emerald-600"}`}>
        {state.status !== "idle" && state.message}
      </p>
    </form>
  );
}
