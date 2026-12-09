import Link from "next/link";
import { Suspense } from "react";
import { getClientTrainers, getTrainerSlugByUserId, getTrainers } from "@/lib/data";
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

// Тренери клієнта з кнопкою переходу на сторінку запису
async function ClientTrainers({ clientId }: { clientId: string }) {
  const trainers = await getClientTrainers(clientId);

  if (trainers.length === 0) {
    return (
      <p className="text-zinc-500">
        Ви ще не записувалися до жодного тренера. Попросіть у свого тренера посилання на його сторінку запису.
      </p>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {trainers.map((trainer) => (
        <li key={trainer.slug} className="rounded-2xl border border-zinc-300 p-5 dark:border-zinc-700">
          <h3 className="text-lg font-semibold">{trainer.name}</h3>
          {trainer.specialization && <p className="text-sm text-zinc-500">{trainer.specialization}</p>}
          <Link
            href={`/t/${trainer.slug}`}
            className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Записатися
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
      <div className="flex gap-3">
        <Link href="/login" className="rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700">
          Увійти
        </Link>
        <Link href="/register" className="rounded-lg border border-zinc-300 px-4 py-2 font-medium hover:border-emerald-500 dark:border-zinc-700">
          Зареєструватися
        </Link>
      </div>
    );
  }

  const { user } = session;
  const trainerSlug = user.role === "trainer" ? await getTrainerSlugByUserId(user.id) : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-300 p-5 dark:border-zinc-700">
        <div>
          <p className="text-lg font-semibold">Вітаємо, {user.name}!</p>
          <p className="text-sm text-zinc-500">
            {user.email} · {ROLE_LABELS[user.role] ?? user.role}
          </p>
        </div>
      </div>

      {trainerSlug && (
        <Link href={`/dashboard/${trainerSlug}`} className="inline-block rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700">
          Перейти до мого кабінету →
        </Link>
      )}

      {user.role === "client" && (
        <div className="space-y-6">
          <section>
            <h2 className="mb-4 text-xl font-semibold">Мої тренери</h2>
            <ClientTrainers clientId={user.id} />
          </section>
          <Link href="/onboarding" className="text-sm text-emerald-600 hover:underline">
            Ви тренер? Створіть профіль тренера →
          </Link>
        </div>
      )}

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
