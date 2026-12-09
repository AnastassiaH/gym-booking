import { AuthForm } from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-sm px-6 py-16">
      <h1 className="mb-6 text-2xl font-bold">Вхід</h1>
      <AuthForm mode="login" />
    </main>
  );
}
