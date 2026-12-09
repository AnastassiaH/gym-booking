"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { bookSlot, type BookingState } from "@/lib/actions/booking";
import type { DaySlots } from "@/lib/slots";

type SlotPickerProps = {
  slug: string;
  days: DaySlots[];
  viewer: "guest" | "client" | "other"; // хто дивиться сторінку
};

const initialState: BookingState = { status: "idle", message: "" };

// "2026-12-14" → "пн, 14 груд."
const formatDay = (date: string) =>
  new Intl.DateTimeFormat("uk-UA", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${date}T12:00:00Z`),
  );

export function SlotPicker({ slug, days, viewer }: SlotPickerProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(bookSlot, initialState);

  // Після успішного запису перечитуємо сторінку, щоб зайнятий слот зник
  useEffect(() => {
    if (state.status === "success") router.refresh();
  }, [state, router]);

  const canBook = viewer === "client";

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
        </p>
      )}

      {/* Одна форма на всі слоти: кнопка, на яку натиснули, передає свій час (name/value) */}
      <form action={formAction} className="space-y-5">
        <input type="hidden" name="slug" value={slug} />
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
                    type="submit"
                    name="startsAt"
                    value={slot.startsAt}
                    disabled={!canBook || pending}
                    className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm transition enabled:hover:border-emerald-500 enabled:hover:text-emerald-600 disabled:opacity-50 dark:border-zinc-700"
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
            )}
          </section>
        ))}
      </form>
    </div>
  );
}
