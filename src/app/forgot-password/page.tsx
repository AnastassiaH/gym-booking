import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto w-full max-w-sm px-6 py-16">
      <h1 className="font-display text-2xl font-bold tracking-tight">Відновлення пароля</h1>
      <p className="mt-2 mb-6 text-sm text-zinc-500">Вкажіть пошту, з якою ви реєструвалися, — надішлемо посилання.</p>
      <ForgotPasswordForm />
    </main>
  );
}
