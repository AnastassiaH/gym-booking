"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { PasswordInput } from "./PasswordInput";

// Сторінка з листа: Better Auth перенаправляє сюди з ?token=... або з ?error=INVALID_TOKEN
export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  if (!token || searchParams.get("error")) {
    return (
      <div className="space-y-4">
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          Посилання недійсне або застаріло (воно діє 1 годину і лише один раз).
        </p>
        <Link href="/forgot-password" className="block text-center text-sm text-emerald-600 hover:underline">
          Надіслати нове посилання
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          Пароль змінено. З міркувань безпеки ми вийшли з акаунта на всіх пристроях — увійдіть з новим паролем.
        </p>
        <Link
          href="/login"
          className="block w-full rounded-lg bg-emerald-600 py-2 text-center font-medium text-white hover:bg-emerald-700"
        >
          Увійти
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("password"));
    if (newPassword !== String(form.get("confirm"))) {
      setError("Паролі не збігаються");
      return;
    }
    setError(null);
    setPending(true);
    const { error } = await authClient.resetPassword({ newPassword, token: token! });
    setPending(false);
    if (error) {
      setError("Посилання недійсне або застаріло. Спробуйте надіслати нове.");
      return;
    }
    setDone(true);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block space-y-1">
        <span className="text-sm">Новий пароль</span>
        <PasswordInput name="password" required minLength={8} autoComplete="new-password" />
        <span className="block text-xs text-zinc-500">Щонайменше 8 символів.</span>
      </label>
      <label className="block space-y-1">
        <span className="text-sm">Повторіть пароль</span>
        <PasswordInput name="confirm" required minLength={8} autoComplete="new-password" />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-emerald-600 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? "Зберігаємо…" : "Зберегти пароль"}
      </button>
    </form>
  );
}
