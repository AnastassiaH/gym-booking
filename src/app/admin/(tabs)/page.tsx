import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/Avatar";
import { StatTile } from "@/components/stats/StatTile";
import { getAdminOverview, getAdminTrainers, requireAdmin } from "@/lib/admin";

// Вкладка «Огляд»: ключові цифри й усі тренери
async function Overview() {
  await requireAdmin();
  const [stats, trainers] = await Promise.all([getAdminOverview(), getAdminTrainers()]);

  return (
    <div className="space-y-10">
      <section aria-label="Ключові показники" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Користувачів" value={stats.users} hint={`нових за місяць: ${stats.newThisMonth}`} />
        <StatTile label="Тренерів" value={stats.trainers} />
        <StatTile label="Клієнтів" value={stats.clients} />
        <StatTile label="Тренувань цього місяця" value={stats.bookingsThisMonth} />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Тренери</h2>
        {trainers.length === 0 ? (
          <p className="text-zinc-500">Тренерів ще немає.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 px-4 dark:divide-zinc-800 dark:border-zinc-800">
            {trainers.map((t) => (
              // Сітка: аватар ліворуч; на телефоні цифри й посилання переносяться під ім'я, на ширшому — в один ряд
              <li key={t.slug} className="grid grid-cols-[2.5rem_1fr] items-center gap-x-4 gap-y-1 py-3 sm:grid-cols-[2.5rem_1fr_auto_auto]">
                <Avatar name={t.name} image={t.image} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {t.name}
                    {t.banned && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">заблоковано</span>}
                    {!t.isPublic && <span className="text-xs font-normal text-zinc-500">не в каталозі</span>}
                  </p>
                  <p className="truncate text-sm text-zinc-500">{t.specialization || t.email}</p>
                </div>
                <p className="col-start-2 text-sm text-zinc-500 tabular-nums sm:col-start-auto">
                  клієнтів: {t.clients}, майбутніх тренувань: {t.upcoming}
                </p>
                <Link href={`/dashboard/${t.slug}`} className="col-start-2 justify-self-start text-sm font-medium sm:col-start-auto text-emerald-700 hover:underline dark:text-emerald-400">
                  Кабінет
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
      <Overview />
    </Suspense>
  );
}
