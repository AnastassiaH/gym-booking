import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/Avatar";
import { BackLink } from "@/components/BackLink";
import { getPublicTrainers } from "@/lib/data";
import { formatDuration } from "@/lib/schedule";

type SearchParams = PageProps<"/find">["searchParams"];

// «Знайти тренера»: каталог тренерів, які погодилися бути в ньому. Доступний і гостям.
// Пошук — звичайна GET-форма: ?q=... в адресі, працює навіть без JavaScript, і результат можна надіслати посиланням.
async function Results({ searchParams }: { searchParams: SearchParams }) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  const trainers = await getPublicTrainers(query);

  return (
    <>
      <form role="search" className="mb-8 flex gap-2">
        <label htmlFor="q" className="sr-only">
          Пошук тренера
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={query}
          placeholder="Ім’я або спеціалізація, наприклад «силові»"
          className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-emerald-500 dark:border-zinc-700"
        />
        <button
          type="submit"
          className="rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white transition hover:bg-emerald-700"
        >
          Знайти
        </button>
      </form>

      {trainers.length === 0 ? (
        <p className="text-zinc-500">
          {query ? `За запитом «${query}» нікого не знайдено.` : "У каталозі поки немає тренерів."}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {trainers.map((trainer) => (
            <li key={trainer.slug}>
              <Link
                href={`/t/${trainer.slug}`}
                className="flex h-full items-center gap-4 rounded-2xl border border-zinc-200 p-5 transition hover:border-emerald-500 dark:border-zinc-800"
              >
                <Avatar name={trainer.name} image={trainer.image} size={56} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold">{trainer.name}</h2>
                  {trainer.specialization && <p className="text-sm text-zinc-500">{trainer.specialization}</p>}
                  <p className="mt-1 text-xs text-zinc-500">Тренування {formatDuration(trainer.slotDurationMinutes)}</p>
                </div>
                <span className="text-sm whitespace-nowrap text-emerald-600">Розклад →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function FindPage(props: PageProps<"/find">) {
  return (
    <>
      <BackLink>Назад</BackLink>
      <main className="mx-auto w-full max-w-3xl px-6 pt-6 pb-12">
        <h1 className="font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">Знайти тренера</h1>
        <p className="mt-2 mb-6 text-zinc-500">Оберіть тренера й запишіться на вільний час.</p>
        <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
          <Results searchParams={props.searchParams} />
        </Suspense>
      </main>
    </>
  );
}
