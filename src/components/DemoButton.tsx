"use client";

import { useFormStatus } from "react-dom";
import { startDemo } from "@/lib/actions/demo";

function SubmitButton({ className }: { className: string }) {
  // Підготовка демо-даних займає секунду-дві — показуємо, що процес іде
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${className} disabled:opacity-60`}>
      {pending ? "Відкриваємо демо…" : "Подивитися демо-кабінет"}
    </button>
  );
}

// Вхід у демо-кабінет тренера без реєстрації
export function DemoButton({ className }: { className: string }) {
  return (
    <form action={startDemo} className="contents">
      <SubmitButton className={className} />
    </form>
  );
}
