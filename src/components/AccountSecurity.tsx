"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { PasswordInput } from "./PasswordInput";

type AccountSecurityProps = {
  email: string;
  emailVerified: boolean;
  hasPassword: boolean; // false — якщо входить лише через Google
};

type Status = { type: "success" | "error"; text: string } | null;

// Блок «Безпека» у профілі: підтвердження email і зміна пароля
export function AccountSecurity({ email, emailVerified, hasPassword }: AccountSecurityProps) {
  const [verifyStatus, setVerifyStatus] = useState<Status>(null);
  const [passwordStatus, setPasswordStatus] = useState<Status>(null);
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);

  async function resendVerification() {
    setSending(true);
    const { error } = await authClient.sendVerificationEmail({ email, callbackURL: "/profile?verified=1" });
    setSending(false);
    setVerifyStatus(
      error
        ? { type: "error", text: "Не вдалося надіслати лист. Спробуйте пізніше." }
        : { type: "success", text: "Лист надіслано. Перевірте пошту (і «Спам»)." },
    );
  }

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setSaving(true);
    const { error } = await authClient.changePassword({
      currentPassword: String(form.get("currentPassword")),
      newPassword: String(form.get("newPassword")),
      revokeOtherSessions: true, // вийти з усіх інших пристроїв
    });
    setSaving(false);
    if (error) {
      setPasswordStatus({ type: "error", text: "Поточний пароль неправильний або новий закороткий" });
      return;
    }
    formElement.reset();
    setPasswordStatus({ type: "success", text: "Пароль змінено. На інших пристроях потрібно буде увійти знову." });
  }

  const message = (status: Status) =>
    status && (
      <p aria-live="polite" className={`text-sm ${status.type === "error" ? "text-red-600" : "text-emerald-600"}`}>
        {status.text}
      </p>
    );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm">
          Email: <b>{email}</b>{" "}
          {emailVerified ? (
            <span className="text-emerald-600">✓ підтверджено</span>
          ) : (
            <span className="text-amber-600">не підтверджено</span>
          )}
        </p>
        {!emailVerified && (
          <>
            <button
              type="button"
              onClick={resendVerification}
              disabled={sending}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm transition hover:border-emerald-500 disabled:opacity-60 dark:border-zinc-700"
            >
              {sending ? "Надсилаємо…" : "Надіслати лист для підтвердження"}
            </button>
            {message(verifyStatus)}
          </>
        )}
      </div>

      {hasPassword ? (
        <form onSubmit={changePassword} className="space-y-3">
          <p className="text-sm font-medium">Змінити пароль</p>
          <label className="block space-y-1">
            <span className="text-sm text-zinc-500">Поточний пароль</span>
            <PasswordInput name="currentPassword" required autoComplete="current-password" />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-zinc-500">Новий пароль (щонайменше 8 символів)</span>
            <PasswordInput name="newPassword" required minLength={8} autoComplete="new-password" />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? "Зберігаємо…" : "Змінити пароль"}
            </button>
            {message(passwordStatus)}
          </div>
        </form>
      ) : (
        <p className="text-sm text-zinc-500">Ви входите через Google — окремий пароль не потрібен.</p>
      )}
    </div>
  );
}
