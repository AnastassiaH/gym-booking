import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/Avatar";
import { PaymentBadge } from "@/components/packages/PaymentBadge";
import { getAdminUser, requireAdmin } from "@/lib/admin";
import { getClientHistory, getClientPackages, getClientTrainers, getClientUpcoming } from "@/lib/data";
import { ROLE_LABELS } from "@/lib/roles";
import { adminLevel } from "@/lib/session-utils";
import { formatDate, formatDateTime } from "@/lib/time";

const card = "divide-y divide-zinc-200 rounded-2xl border border-zinc-200 px-4 dark:divide-zinc-800 dark:border-zinc-800";

// Картка клієнта для адміна: лише перегляд — тренери, тренування, пакети.
// Кабінет /my показує дані того, хто увійшов, тому для адміна окрема сторінка з id в адресі.
async function UserDetails({ params }: PageProps<"/admin/users/[userId]">) {
  await requireAdmin();
  const { userId } = await params;
  const user = await getAdminUser(userId);
  if (!user) notFound();

  const [trainers, upcoming, history, packages] = await Promise.all([
    getClientTrainers(user.id),
    getClientUpcoming(user.id),
    getClientHistory(user.id),
    getClientPackages(user.id),
  ]);
  const level = adminLevel(user);

  return (
    <div className="space-y-10">
      <Link href="/admin/users" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-emerald-600">
        <span aria-hidden="true">←</span> Усі користувачі
      </Link>

      <header className="flex items-start gap-4">
        <Avatar name={user.name} image={user.image} size={64} />
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">{user.name}</h2>
          <p className="mt-1 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{ROLE_LABELS[user.role]}</span>
            {level && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                {ROLE_LABELS[level]}
              </span>
            )}
            {user.banned && (
              <span className="rounded-full bg-red-50 px-2 py-0.5 text-red-700 dark:bg-red-950 dark:text-red-300">
                заблоковано{user.banReason ? `: ${user.banReason}` : ""}
              </span>
            )}
          </p>
          <p className="mt-2 text-sm text-zinc-500 break-all">
            {user.email}
            {user.phone && `, ${user.phone}`}
          </p>
          <p className="text-sm text-zinc-500">
            Зареєструвався(лась) {formatDate(user.createdAt.toISOString().slice(0, 10))}
          </p>
          {user.trainerSlug && (
            <Link href={`/dashboard/${user.trainerSlug}`} className="mt-2 inline-block text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400">
              Відкрити кабінет тренера
            </Link>
          )}
        </div>
      </header>

      <section>
        <h3 className="mb-3 text-lg font-semibold">Тренери</h3>
        {trainers.length === 0 ? (
          <p className="text-zinc-500">Ще не записувався(лась) до жодного тренера.</p>
        ) : (
          <ul className={card}>
            {trainers.map((t) => (
              <li key={t.slug} className="flex items-center gap-3 py-3">
                <Avatar name={t.name} image={t.image} size={36} />
                <Link href={`/dashboard/${t.slug}`} className="font-medium hover:text-emerald-600">
                  {t.name}
                </Link>
                {t.specialization && <span className="truncate text-sm text-zinc-500">{t.specialization}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-lg font-semibold">Найближчі тренування</h3>
        {upcoming.length === 0 ? (
          <p className="text-zinc-500">Запланованих тренувань немає.</p>
        ) : (
          <ul className={card}>
            {upcoming.map((b) => (
              <li key={b.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                <span className="font-medium capitalize">{formatDateTime(b.startsAt, b.timezone)}</span>
                <span className="text-zinc-500">{b.trainerName}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-lg font-semibold">Пакети</h3>
        {packages.length === 0 ? (
          <p className="text-zinc-500">Активних пакетів немає.</p>
        ) : (
          <ul className={card}>
            {packages.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
                <span className="font-medium">
                  {p.trainerName}: залишилось {p.remaining} з {p.totalSessions}
                </span>
                <PaymentBadge status={p.paymentStatus} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-lg font-semibold">Історія</h3>
        {history.length === 0 ? (
          <p className="text-zinc-500">Ще не було тренувань.</p>
        ) : (
          <ul className={card}>
            {history.map((b) => (
              <li key={b.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                <span className={`capitalize ${b.status === "cancelled" ? "text-zinc-400 line-through" : ""}`}>
                  {formatDateTime(b.startsAt, b.timezone)}
                </span>
                <span className="text-zinc-500">
                  {b.trainerName}
                  {b.status === "cancelled" && ", скасовано"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function AdminUserPage(props: PageProps<"/admin/users/[userId]">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
      <UserDetails {...props} />
    </Suspense>
  );
}
