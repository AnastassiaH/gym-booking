import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/Avatar";
import { getClientTrainers } from "@/lib/data";
import { requireRole } from "@/lib/session";

// «Мої тренери»: тренери клієнта з переходом на сторінку запису
async function MyTrainers() {
  const session = await requireRole("client");
  const trainers = await getClientTrainers(session.user.id);

  return (
    <>
      {trainers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-6 text-center dark:border-zinc-700">
          <p className="text-zinc-500">Ви ще не записувалися до жодного тренера.</p>
          <Link
            href="/find"
            className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Знайти тренера
          </Link>
          <p className="mt-3 text-xs text-zinc-500">Або попросіть у свого тренера посилання на його сторінку запису.</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {trainers.map((trainer) => (
            <li key={trainer.slug} className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
              <div className="flex items-center gap-3">
                <Avatar name={trainer.name} image={trainer.image} size={48} />
                <div>
                  <h2 className="text-lg font-semibold">{trainer.name}</h2>
                  {trainer.specialization && <p className="text-sm text-zinc-500">{trainer.specialization}</p>}
                </div>
              </div>
              <Link
                href={`/t/${trainer.slug}`}
                className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
              >
                Записатися
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-10 border-t border-zinc-200 pt-6 text-sm text-zinc-500 dark:border-zinc-800">
        Ви тренер?{" "}
        <Link href="/onboarding" className="text-emerald-600 hover:underline">
          Створіть профіль тренера →
        </Link>
      </p>
    </>
  );
}

export default function TrainersPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">Мої тренери</h1>
        <Link href="/find" className="text-sm font-medium text-emerald-600 hover:underline">
          Знайти ще тренера →
        </Link>
      </div>
      <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
        <MyTrainers />
      </Suspense>
    </main>
  );
}
