"use client";

import { useFormStatus } from "react-dom";
import { connectTelegram, disconnectTelegram } from "@/lib/actions/telegram";

function Submit({ children, pendingText, variant }: { children: string; pendingText: string; variant: "primary" | "secondary" }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={
        variant === "primary"
          ? "rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          : "rounded-lg border border-zinc-300 px-4 py-2 text-sm transition hover:border-red-500 hover:text-red-600 disabled:opacity-60 dark:border-zinc-700"
      }
    >
      {pending ? pendingText : children}
    </button>
  );
}

// Підключення бота в профілі: нагадування про тренування й сповіщення про записи
export function TelegramConnect({ connected, available }: { connected: boolean; available: boolean }) {
  if (!available) {
    return <p className="text-sm text-zinc-500">Сповіщення в Telegram зараз недоступні.</p>;
  }

  if (connected) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">✅ Telegram підключено: сюди приходять нагадування й сповіщення.</p>
        <form action={disconnectTelegram}>
          <Submit variant="secondary" pendingText="Відключаємо…">
            Відключити
          </Submit>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-zinc-600 dark:text-zinc-300">
        Нагадування за день до тренування, а тренерам — сповіщення про нові записи, перенесення й скасування.
      </p>
      <form action={connectTelegram}>
        <Submit variant="primary" pendingText="Відкриваємо Telegram…">
          Підключити Telegram
        </Submit>
      </form>
      <p className="text-xs text-zinc-500">Відкриється наш бот — натисніть у ньому «Start». Посилання діє 15 хвилин.</p>
    </div>
  );
}
