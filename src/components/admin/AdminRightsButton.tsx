"use client";

import { useActionState, useEffect, useRef } from "react";
import { setAdmin, type AdminState } from "@/lib/actions/admin";
import { ConfirmDialog } from "../ConfirmDialog";

const initialState: AdminState = { status: "idle", message: "" };

// Видати / забрати права адміна (лише для супер-адміна)
export function AdminRightsButton({ userId, name, grant }: { userId: string; name: string; grant: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, formAction, pending] = useActionState(setAdmin, initialState);

  useEffect(() => {
    if (state.status === "success") dialogRef.current?.close();
  }, [state]);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm transition hover:border-emerald-500 dark:border-zinc-700"
      >
        {grant ? "Зробити адміном" : "Забрати права адміна"}
      </button>

      <ConfirmDialog
        ref={dialogRef}
        title={grant ? "Видати права адміна?" : "Забрати права адміна?"}
        action={formAction}
        pending={pending}
        confirmLabel={grant ? "Видати права" : "Забрати права"}
        tone={grant ? "primary" : "danger"}
        error={state.status === "error" ? state.message : null}
      >
        <input type="hidden" name="userId" value={userId} />
        <input type="hidden" name="grant" value={String(grant)} />
        <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{name}</p>
        <p className="mt-2 text-sm">
          {grant
            ? "Свій кабінет лишиться як є, а в шапці з'явиться «Адмін-панель»: статистика, усі користувачі, блокування, доступ до кабінетів тренерів."
            : "Користувач втратить доступ до адмін-панелі. Його кабінет лишиться як є."}
        </p>
      </ConfirmDialog>
    </>
  );
}
