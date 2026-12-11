import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LogoMark } from "@/components/LogoMark";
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

  // Гість: лого і картка з двома кнопками
  if (!session) return <GuestWelcome />;

  const { user } = session;

  // Хто увійшов — одразу у свій кабінет. Головна лишається для гостей і адмінів.
  const homePath = await getHomePath(user);
  if (homePath) redirect(homePath);

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Gym Booking</h1>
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

function GuestWelcome() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-300 p-8 text-center dark:border-zinc-700">
        <LogoMark size={64} className="mx-auto" />
        <h1 className="mt-4 text-3xl font-bold">
          Gym <span className="text-emerald-600">Booking</span>
        </h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-300">
          Розклад, клієнти й пакети тренувань для персональних тренерів. Клієнти записуються самі — без переписок у
          месенджерах.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <Link
            href="/login"
            className="w-full rounded-lg bg-emerald-600 py-2.5 font-medium text-white transition hover:bg-emerald-700"
          >
            Увійти
          </Link>
          <Link
            href="/register"
            className="w-full rounded-lg border border-zinc-300 py-2.5 font-medium transition hover:border-emerald-500 dark:border-zinc-700"
          >
            Зареєструватися
          </Link>
        </div>

        <Link href="/find" className="mt-6 inline-block text-sm text-emerald-600 hover:underline">
          Переглянути тренерів →
        </Link>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
        <HomeContent />
      </Suspense>
    </main>
  );
}
