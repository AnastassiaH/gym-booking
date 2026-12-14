"use client";

import type { ReactNode, RefObject } from "react";

type ConfirmDialogProps = {
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  children: ReactNode; // текст вікна і приховані поля форми
  action: (formData: FormData) => void; // серверна дія (з useActionState)
  pending: boolean;
  confirmLabel: string;
  pendingLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  error?: string | null;
  onClose?: () => void;
};

// Модальне вікно підтвердження на нативному <dialog>.
// showModal() дає з коробки: фокус усередині вікна, закриття по Esc,
// затемнення фону, і решта сторінки недоступна, поки вікно відкрите.
export function ConfirmDialog({
  ref,
  title,
  children,
  action,
  pending,
  confirmLabel,
  pendingLabel = "Зберігаємо…",
  cancelLabel = "Скасувати",
  tone = "primary",
  error,
  onClose,
}: ConfirmDialogProps) {
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      // Вікно "піднято" над сторінкою: світліша поверхня, тонка рамка й затемнений розмитий фон
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-6 text-zinc-900 shadow-2xl ring-1 ring-black/5 backdrop:bg-black/60 backdrop:backdrop-blur-sm dark:bg-zinc-800 dark:text-zinc-100 dark:ring-white/10"
    >
      <form action={action}>
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{children}</div>

        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {/* Першою стоїть безпечна кнопка: на ній фокус, тож випадковий Enter нічого не зробить */}
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => ref.current?.close()}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={pending}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition disabled:opacity-50 ${
              tone === "danger" ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            {pending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
