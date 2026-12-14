"use client";

import Link from "next/link";
import { useEffect } from "react";

type ErrorStateProps = {
  error: unknown;
  retry: () => void;
};

// Дружній екран помилки замість технічного тексту.
// У продакшні Next.js не передає в браузер текст серверної помилки (щоб не розкрити деталі),
// лише digest — код, за яким помилку можна знайти в логах Vercel.
export function ErrorState({ error, retry }: ErrorStateProps) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  useEffect(() => {
    console.error(error); // для розробника — у консолі браузера
  }, [error]);

  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-6 py-16 text-center">
      <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-amber-100 text-2xl dark:bg-amber-950">
        ⚠️
      </span>
      <h1 className="mt-4 font-display text-2xl font-bold tracking-tight">Щось пішло не так</h1>
      <p className="mt-2 text-zinc-500">
        Можливо, зник зв’язок з інтернетом або сервер на мить не відповів. Ваші дані в безпеці — спробуйте ще раз.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white transition hover:bg-emerald-700"
        >
          Спробувати ще раз
        </button>
        <Link href="/" className="rounded-lg border border-zinc-300 px-4 py-2 font-medium transition hover:border-emerald-500 dark:border-zinc-700">
          На головну
        </Link>
      </div>
      {digest && <p className="mt-6 text-xs text-zinc-400">Код помилки: {digest}</p>}
    </div>
  );
}
