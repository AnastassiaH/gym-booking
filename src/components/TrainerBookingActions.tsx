"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import type { BookingState } from "@/lib/actions/booking";
import { trainerCancelBooking } from "@/lib/actions/trainer-bookings";
import { ConfirmDialog } from "./ConfirmDialog";

const initialState: BookingState = { status: "idle", message: "" };

type TrainerBookingActionsProps = {
  slug: string;
  bookingId: string;
  clientName: string;
  label: string; // "пт, 18 груд., 10:00"
};

// «Перенести» і «Скасувати» біля майбутнього запису в кабінеті тренера
export function TrainerBookingActions({ slug, bookingId, clientName, label }: TrainerBookingActionsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, formAction, pending] = useActionState(trainerCancelBooking, initialState);

  useEffect(() => {
    if (state.status === "success") dialogRef.current?.close();
  }, [state]);

  const button = "rounded-lg px-2 py-1 text-sm text-zinc-500 transition";

  return (
    <div className="ml-auto flex items-center gap-1">
      <Link href={`/dashboard/${slug}/bookings/${bookingId}/reschedule`} className={`${button} hover:text-emerald-600`}>
        Перенести
      </Link>
      <button type="button" onClick={() => dialogRef.current?.showModal()} className={`${button} hover:text-red-600`}>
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
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="bookingId" value={bookingId} />
        <p>
          Клієнт: <b>{clientName}</b>
        </p>
        <p className="mt-1 text-xl font-bold capitalize text-zinc-900 dark:text-zinc-100">{label}</p>
        <p className="mt-2 text-xs">Клієнт отримає лист. Тренування не спишеться з пакета.</p>
      </ConfirmDialog>
    </div>
  );
}
