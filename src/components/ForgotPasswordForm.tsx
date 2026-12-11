"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-emerald-500 dark:border-zinc-700";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const email = String(new FormData(event.currentTarget).get("email"));
    // redirectTo — наша сторінка, куди Better Auth поверне з токеном із листа
    await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setPending(false);
    // Відповідь однакова, чи є така пошта, чи ні — щоб не можна було перевіряти, хто зареєстрований
    setSent(true);
  }

  if (sent) {
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          Якщо акаунт з такою поштою існує, ми надіслали лист з посиланням для зміни пароля. Перевірте також «Спам».
        </p>
        <Link href="/login" className="block text-center text-sm text-emerald-600 hover:underline">
          ← Повернутися до входу
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block space-y-1">
        <span className="text-sm">Email</span>
        <input name="email" type="email" required autoComplete="email" className={inputClass} />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-emerald-600 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? "Надсилаємо…" : "Надіслати посилання"}
      </button>
      <Link href="/login" className="block text-center text-sm text-zinc-500 hover:text-emerald-600">
        ← Я згадав(-ла) пароль
      </Link>
    </form>
  );
}
