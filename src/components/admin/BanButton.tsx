"use client";

import { useActionState, useEffect, useRef } from "react";
import { setBanned, type AdminState } from "@/lib/actions/admin";
import { ConfirmDialog } from "../ConfirmDialog";

const initialState: AdminState = { status: "idle", message: "" };

// Заблокувати / розблокувати з підтвердженням
export function BanButton({ userId, name, banned }: { userId: string; name: string; banned: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, formAction, pending] = useActionState(setBanned, initialState);

  useEffect(() => {
    if (state.status === "success") dialogRef.current?.close();
  }, [state]);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className={`rounded-lg border px-3 py-1.5 text-sm transition dark:border-zinc-700 ${
          banned ? "border-zinc-300 hover:border-emerald-500" : "border-zinc-300 hover:border-red-500 hover:text-red-600"
        }`}
      >
        {banned ? "Розблокувати" : "Заблокувати"}
      </button>

      <ConfirmDialog
        ref={dialogRef}
        title={banned ? "Розблокувати користувача?" : "Заблокувати користувача?"}
        action={formAction}
        pending={pending}
        confirmLabel={banned ? "Розблокувати" : "Заблокувати"}
        pendingLabel="Зберігаємо…"
        tone={banned ? "primary" : "danger"}
        error={state.status === "error" ? state.message : null}
      >
        <input type="hidden" name="userId" value={userId} />
        <input type="hidden" name="banned" value={String(!banned)} />
        <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{name}</p>
        {banned ? (
          <p className="mt-2 text-sm">Користувач знову зможе входити в акаунт.</p>
        ) : (
          <>
            <p className="mt-2 text-sm">Користувача одразу викине з усіх пристроїв, і він не зможе увійти ні паролем, ні через Google.</p>
            <label className="mt-3 block text-sm">
              Причина <span className="text-zinc-500">(необов’язково)</span>
              <input
                name="reason"
                maxLength={200}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-emerald-500 dark:border-zinc-700"
              />
            </label>
          </>
        )}
      </ConfirmDialog>
    </>
  );
}
