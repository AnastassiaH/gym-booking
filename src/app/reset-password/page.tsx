import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto w-full max-w-sm px-6 py-16">
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight">Новий пароль</h1>
      {/* Suspense потрібен, бо форма читає токен з адреси (useSearchParams) */}
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}
