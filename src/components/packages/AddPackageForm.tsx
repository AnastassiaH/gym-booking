"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createPackage, type PackageState } from "@/lib/actions/packages";

const initialState: PackageState = { status: "idle", message: "" };
const input =
  "w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:border-zinc-700";

// Тренер додає пакет клієнту. Форма схована в <details>, щоб не займати місце.
export function AddPackageForm({ slug, clientId, today }: { slug: string; clientId: string; today: string }) {
  const [state, formAction, pending] = useActionState(createPackage, initialState);
  const [kind, setKind] = useState<"with_expiry" | "no_expiry">("with_expiry");
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Після успіху — очистити й згорнути форму
  useEffect(() => {
    if (state.status !== "success") return;
    formRef.current?.reset();
    if (detailsRef.current) detailsRef.current.open = false;
  }, [state]);

  return (
    <details ref={detailsRef} className="group rounded-2xl border border-dashed border-zinc-300 p-4 dark:border-zinc-700">
      <summary className="cursor-pointer text-sm font-medium text-emerald-600">+ Додати пакет</summary>
      <form ref={formRef} action={formAction} className="mt-4 space-y-4">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="clientId" value={clientId} />

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm">Кількість тренувань</span>
            <input name="totalSessions" type="number" min={1} max={100} defaultValue={8} required className={input} />
          </label>
          <label className="block space-y-1">
            <span className="text-sm">
              Ціна, грн <span className="text-zinc-500">(необов’язково)</span>
            </span>
            <input name="priceUah" type="number" min={0} step={1} inputMode="numeric" className={input} />
          </label>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm">Термін дії</legend>
          <div className="flex flex-wrap gap-4 text-sm">
            {(
              [
                ["with_expiry", "До певної дати"],
                ["no_expiry", "Без терміну"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="kind"
                  value={value}
                  checked={kind === value}
                  onChange={() => setKind(value)}
                  className="accent-emerald-600"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm">Діє з</span>
            <input name="validFrom" type="date" defaultValue={today} required className={input} />
          </label>
          {kind === "with_expiry" && (
            <label className="block space-y-1">
              <span className="text-sm">Діє до (включно)</span>
              <input name="validUntil" type="date" min={today} required className={input} />
            </label>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="alreadyPaid" className="size-4 accent-emerald-600" />
          Клієнт уже оплатив
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {pending ? "Додаємо…" : "Додати пакет"}
          </button>
          <p aria-live="polite" className={`text-sm ${state.status === "error" ? "text-red-600" : "text-emerald-600"}`}>
            {state.status !== "idle" && state.message}
          </p>
        </div>
      </form>
    </details>
  );
}
