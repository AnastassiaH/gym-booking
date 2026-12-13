"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { bookSlot, type BookingState } from "@/lib/actions/booking";
import { rescheduleBooking } from "@/lib/actions/client-bookings";
import type { DaySlots } from "@/lib/slots";
import { ConfirmDialog } from "./ConfirmDialog";

type SlotPickerProps = {
  slug: string;
  trainerName: string;
  days: DaySlots[];
  // хто дивиться сторінку; "blocked" — клієнт, якому тренер вимкнув самозапис
  viewer: "guest" | "client" | "other" | "blocked";
  // Якщо передано — режим перенесення цього запису замість нового запису
  rescheduleBookingId?: string;
  // Яка серверна дія переносить запис (за замовчуванням — перенесення клієнтом)
  rescheduleAction?: (prev: BookingState, formData: FormData) => Promise<BookingState>;
  personLabel?: string; // підпис у вікні підтвердження: "Тренер" або "Клієнт"
  // Дія для нового запису (за замовчуванням — клієнт записується сам) і додаткові поля форми
  bookAction?: (prev: BookingState, formData: FormData) => Promise<BookingState>;
  hiddenFields?: Record<string, string>;
};

type SelectedSlot = { startsAt: string; label: string };

const initialState: BookingState = { status: "idle", message: "" };

// "2026-12-14" → "пн, 14 груд."
const formatDay = (date: string) =>
  new Intl.DateTimeFormat("uk-UA", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${date}T12:00:00Z`),
  );

export function SlotPicker({
  slug,
  trainerName,
  days,
  viewer,
  rescheduleBookingId,
  rescheduleAction = rescheduleBooking,
  personLabel = "Тренер",
  bookAction = bookSlot,
  hiddenFields = {},
}: SlotPickerProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<SelectedSlot | null>(null);
  // Той самий вибір слотів, але інша серверна дія
  const [state, formAction, pending] = useActionState(
    rescheduleBookingId ? rescheduleAction : bookAction,
    initialState,
  );

  // Дія завершилась (успіх чи помилка) → закриваємо вікно; після успіху перечитуємо
  // сторінку, щоб зайнятий слот зник. (Перенесення після успіху само переходить на /my.)
  useEffect(() => {
    if (state === initialState) return;
    dialogRef.current?.close();
    if (state.status === "success") router.refresh();
  }, [state, router]);

  // Клік по слоту лише вибирає час і відкриває підтвердження — запис ще НЕ створюється
  function openConfirm(slot: SelectedSlot) {
    setSelected(slot);
    dialogRef.current?.showModal();
  }

  const canBook = viewer === "client";
  const isReschedule = Boolean(rescheduleBookingId);

  return (
    <div className="space-y-6">
      {viewer === "guest" && (
        <p className="rounded-lg bg-zinc-100 px-4 py-3 text-sm dark:bg-zinc-800">
          Щоб записатися,{" "}
          <Link href={`/login?next=/t/${slug}`} className="text-emerald-600 hover:underline">
            увійдіть
          </Link>{" "}
          або{" "}
          <Link href={`/register?next=/t/${slug}`} className="text-emerald-600 hover:underline">
            зареєструйтеся
          </Link>
          .
        </p>
      )}
      {viewer === "blocked" && (
        <p className="rounded-lg bg-zinc-100 px-4 py-3 text-sm dark:bg-zinc-800">
          Записатися онлайн до цього тренера не можна — домовтеся про час із тренером напряму.
        </p>
      )}
      {viewer === "other" && (
        <p className="rounded-lg bg-zinc-100 px-4 py-3 text-sm dark:bg-zinc-800">
          Записуватися можуть лише клієнти. Так цю сторінку бачать ваші клієнти.
        </p>
      )}

      {state.status !== "idle" && (
        <p
          role="status"
          className={`rounded-lg px-4 py-3 text-sm ${
            state.status === "success"
              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
              : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-200"
          }`}
        >
          {state.message}
          {state.status === "success" && !isReschedule && (
            <>
              {" "}
              <Link href="/my" className="font-medium underline">
                Мої тренування →
              </Link>
            </>
          )}
        </p>
      )}

      <div className="space-y-5">
        {days.length === 0 && <p className="text-zinc-500">Найближчим часом тренер не працює.</p>}
        {days.map((day) => (
          <section key={day.date}>
            <h3 className="mb-2 font-medium capitalize">{formatDay(day.date)}</h3>
            {day.slots.length === 0 ? (
              <p className="text-sm text-zinc-500">Вільних слотів немає</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {day.slots.map((slot) => (
                  <button
                    key={slot.startsAt}
                    type="button"
                    disabled={!canBook || pending}
                    onClick={() => openConfirm({ startsAt: slot.startsAt, label: `${formatDay(day.date)}, ${slot.time}` })}
                    className={`rounded-lg border px-3 py-1.5 text-sm transition enabled:hover:border-emerald-500 enabled:hover:text-emerald-600 disabled:opacity-50 ${
                      selected?.startsAt === slot.startsAt
                        ? "border-emerald-500 text-emerald-600"
                        : "border-zinc-300 dark:border-zinc-700"
                    }`}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>

      <ConfirmDialog
        ref={dialogRef}
        title={isReschedule ? "Перенести тренування?" : "Підтвердіть запис"}
        action={formAction}
        pending={pending}
        confirmLabel={isReschedule ? "Перенести" : "Записатися"}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <>
            <input type="hidden" name="slug" value={slug} />
            <input type="hidden" name="startsAt" value={selected.startsAt} />
            {rescheduleBookingId && <input type="hidden" name="bookingId" value={rescheduleBookingId} />}
            {Object.entries(hiddenFields).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <p>
              {personLabel}: <b>{trainerName}</b>
            </p>
            <p className="mt-1 text-xl font-bold capitalize text-zinc-900 dark:text-zinc-100">{selected.label}</p>
          </>
        )}
      </ConfirmDialog>
    </div>
  );
}
