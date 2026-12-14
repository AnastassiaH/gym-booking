import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { GuestLanding } from "@/components/home/GuestLanding";
import { getTrainers } from "@/lib/data";
import { getHomePath } from "@/lib/home";
import { ROLE_LABELS } from "@/lib/roles";
import { getSession, isAdmin } from "@/lib/session";

// Список усіх тренерів — бачать лише адміни
async function TrainersList() {
  const trainers = await getTrainers();

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {trainers.map((trainer) => (
        <li key={trainer.slug}>
          <Link
            href={`/dashboard/${trainer.slug}`}
            className="block rounded-2xl border border-zinc-200 p-5 transition hover:border-emerald-500 dark:border-zinc-800"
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

  // Гість: лендинг з прикладом розкладу
  if (!session) return <GuestLanding />;

  const { user } = session;

  // Хто увійшов — одразу у свій кабінет. Головна лишається для гостей і адмінів.
  const homePath = await getHomePath(user);
  if (homePath) redirect(homePath);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 px-6 py-12">
      <h1 className="font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">Gym Booking</h1>
      <div className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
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
    <main className="flex-1">
      <Suspense fallback={<p className="mx-auto max-w-3xl px-6 py-12 text-zinc-500">Завантаження…</p>}>
        <HomeContent />
      </Suspense>
    </main>
  );
}
