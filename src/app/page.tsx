import Link from "next/link";
import { Suspense } from "react";
import { getTrainers } from "@/lib/data";

async function TrainersList() {
  const trainers = await getTrainers();

  if (trainers.length === 0) {
    return (
      <p className="text-zinc-500">
        Тренерів ще немає. Запустіть <code>npm run db:seed</code>, щоб додати тестові дані.
      </p>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {trainers.map((trainer) => (
        <li key={trainer.slug}>
          <Link
            href={`/dashboard/${trainer.slug}`}
            className="block rounded-2xl border border-zinc-300 p-5 transition hover:border-emerald-500 dark:border-zinc-700"
          >
            <h2 className="text-lg font-semibold">{trainer.name}</h2>
            {trainer.specialization && (
              <p className="text-sm text-zinc-500">{trainer.specialization}</p>
            )}
            <p className="mt-3 text-sm text-emerald-600">Відкрити кабінет →</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold">Gym Booking</h1>
      <p className="mt-2 mb-8 text-zinc-500">
        Демо-режим: поки немає авторизації, можна відкрити кабінет будь-якого тренера.
      </p>

      <Suspense fallback={<p className="text-zinc-500">Завантаження тренерів…</p>}>
        <TrainersList />
      </Suspense>
    </main>
  );
}
