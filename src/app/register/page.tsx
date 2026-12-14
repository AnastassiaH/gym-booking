import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-sm px-6 py-16">
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight">Реєстрація</h1>
      {/* Suspense потрібен, бо форма читає параметри адреси (useSearchParams) */}
      <Suspense>
        <AuthForm mode="register" />
      </Suspense>
    </main>
  );
}
