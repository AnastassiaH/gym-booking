"use client";

import { useActionState, useEffect, useRef } from "react";
import type { BookingState } from "@/lib/actions/booking";
import { cancelBooking } from "@/lib/actions/client-bookings";
import { ConfirmDialog } from "./ConfirmDialog";

const initialState: BookingState = { status: "idle", message: "" };

type CancelBookingButtonProps = {
  bookingId: string;
  label: string; // "вт, 15 груд., 12:00"
  trainerName: string;
};

// Скасування з підтвердженням у модальному вікні
export function CancelBookingButton({ bookingId, label, trainerName }: CancelBookingButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, formAction, pending] = useActionState(cancelBooking, initialState);

  // Успіх → закриваємо вікно (список оновиться через revalidatePath у серверній дії)
  useEffect(() => {
    if (state.status === "success") dialogRef.current?.close();
  }, [state]);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm transition hover:border-red-500 hover:text-red-600 dark:border-zinc-700"
      >
        Скасувати
      </button>

      <ConfirmDialog
        ref={dialogRef}
        title="Скасувати тренування?"
        action={formAction}
        pending={pending}
        confirmLabel="Так, скасувати"
        pendingLabel="Скасовуємо…"
        cancelLabel="Ні"
        tone="danger"
        error={state.status === "error" ? state.message : null}
      >
        <input type="hidden" name="bookingId" value={bookingId} />
        <p>
          Тренер: <b>{trainerName}</b>
        </p>
        <p className="mt-1 text-xl font-bold capitalize text-zinc-900 dark:text-zinc-100">{label}</p>
        <p className="mt-2 text-xs">Тренування не спишеться з пакета.</p>
      </ConfirmDialog>
    </>
  );
}
