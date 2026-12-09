"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type AuthFormProps = {
  mode: "login" | "register";
};

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-emerald-500 dark:border-zinc-700";

// Форма входу та реєстрації. Це клієнтський компонент, бо в ній є стан
// (поля, помилка, завантаження) і обробник відправки.
export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Куди повернути після входу (наприклад, на сторінку тренера).
  // Дозволяємо лише внутрішні адреси, щоб не можна було перенаправити
  // користувача на чужий сайт (open redirect).
  const nextParam = searchParams.get("next");
  const next = nextParam?.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"client" | "trainer">("client");
  const isLogin = mode === "login";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    // Better Auth сам надсилає запит на /api/auth/... і зберігає cookie сесії
    const { error } = isLogin
      ? await authClient.signIn.email({ email, password })
      : await authClient.signUp.email({ email, password, name: String(form.get("name")) });

    setPending(false);

    if (error) {
      setError(
        isLogin
          ? "Неправильна пошта або пароль"
          : (error.message ?? "Не вдалося зареєструватися"),
      );
      return;
    }

    // Тренер після реєстрації заповнює анкету. Сама роль "trainer"
    // встановлюється на сервері лише після збереження анкети.
    router.push(!isLogin && role === "trainer" ? "/onboarding" : next);
    router.refresh(); // перечитати серверні компоненти вже з новою сесією
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!isLogin && (
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="mb-1 text-sm">Я реєструюся як</legend>
          {(
            [
              ["client", "Клієнт"],
              ["trainer", "Тренер"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-sm transition ${
                role === value
                  ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                  : "border-zinc-300 dark:border-zinc-700"
              }`}
            >
              <input
                type="radio"
                name="role"
                value={value}
                checked={role === value}
                onChange={() => setRole(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </fieldset>
      )}

      {!isLogin && (
        <label className="block space-y-1">
          <span className="text-sm">Ім&apos;я</span>
          <input name="name" required autoComplete="name" className={inputClass} />
        </label>
      )}

      <label className="block space-y-1">
        <span className="text-sm">Email</span>
        <input name="email" type="email" required autoComplete="email" className={inputClass} />
      </label>

      <label className="block space-y-1">
        <span className="text-sm">Пароль</span>
        <div className="relative">
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete={isLogin ? "current-password" : "new-password"}
            className={`${inputClass} pr-10`}
          />
          {/* type="button", щоб клік не відправляв форму */}
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Приховати пароль" : "Показати пароль"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-zinc-500 hover:text-emerald-600"
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-emerald-600 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? "Зачекайте…" : isLogin ? "Увійти" : "Зареєструватися"}
      </button>

      <p className="text-center text-sm text-zinc-500">
        {isLogin ? "Ще немає акаунта? " : "Вже маєте акаунт? "}
        <Link
          href={`${isLogin ? "/register" : "/login"}${next !== "/" ? `?next=${next}` : ""}`}
          className="text-emerald-600 hover:underline"
        >
          {isLogin ? "Зареєструватися" : "Увійти"}
        </Link>
      </p>
    </form>
  );
}

function EyeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.7 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.2 3.2" />
      <path d="M6.6 6.6C3.9 8.3 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="m2 2 20 20" />
    </svg>
  );
}
