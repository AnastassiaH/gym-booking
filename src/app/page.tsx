import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getTrainers } from "@/lib/data";
import { getHomePath } from "@/lib/home";
import { getSession, isAdmin } from "@/lib/session";

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Супер-адмін",
  admin: "Адмін",
  trainer: "Тренер",
  client: "Клієнт",
};

// Список усіх тренерів — бачать лише адміни
async function TrainersList() {
  const trainers = await getTrainers();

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

async function HomeContent() {
  const session = await getSession();

  // Гість: пропонуємо увійти або зареєструватися
  if (!session) {
    return (
      <div className="space-y-6">
        <p className="max-w-xl text-lg text-zinc-600 dark:text-zinc-300">
          Розклад, клієнти й пакети тренувань для персональних тренерів. Клієнти записуються самі — без переписок у месенджерах.
        </p>
        <div className="flex gap-3">
          <Link href="/login" className="rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700">
            Увійти
          </Link>
          <Link href="/register" className="rounded-lg border border-zinc-300 px-4 py-2 font-medium hover:border-emerald-500 dark:border-zinc-700">
            Зареєструватися
          </Link>
        </div>
      </div>
    );
  }

  const { user } = session;

  // Хто увійшов — одразу у свій кабінет. Головна лишається для гостей і адмінів.
  const homePath = await getHomePath(user);
  if (homePath) redirect(homePath);

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-zinc-300 p-5 dark:border-zinc-700">
        <p className="text-lg font-semibold">Вітаємо, {user.name}!</p>
        <p className="text-sm text-zinc-500">
          {user.email} · {ROLE_LABELS[user.role] ?? user.role}
        </p>
      </div>

      {isAdmin(user.role) && (
        <section>
          <h2 className="mb-4 text-xl font-semibold">Усі тренери</h2>
          <TrainersList />
        </section>
      )}
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="mb-8 text-3xl font-bold">Gym Booking</h1>
      <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
        <HomeContent />
      </Suspense>
    </main>
  );
}
