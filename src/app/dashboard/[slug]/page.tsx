import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientCard } from "@/components/ClientCard";
import { getTrainerDashboard } from "@/lib/data";
import { isAdmin, requireSession } from "@/lib/session";

// Кабінет тренера: бачить лише сам тренер і адміни.
// Перевірка прав — на сервері, а не лише прихованими кнопками.
async function Dashboard({ params }: { params: PageProps<"/dashboard/[slug]">["params"] }) {
  const session = await requireSession(); // не увійшов → на /login
  const { slug } = await params;
  const data = await getTrainerDashboard(slug);

  if (!data) notFound();

  const { trainer, clients } = data;

  // Чужий кабінет можуть відкрити лише адміни
  const isOwner = trainer.userId === session.user.id;
  if (!isOwner && !isAdmin(session.user.role)) redirect("/");

  return (
    <>
      <h1 className="text-3xl font-bold">Кабінет: {trainer.name}</h1>
      <p className="mt-2 mb-8 text-zinc-500">
        {trainer.specialization} · тренування {trainer.slotDurationMinutes} хв ·{" "}
        клієнтів: {clients.length}
      </p>

      {isOwner && (
        <div className="mb-8 rounded-xl border border-emerald-500/40 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
          Посилання для ваших клієнтів:{" "}
          <Link href={`/t/${trainer.slug}`} className="font-semibold underline">
            /t/{trainer.slug}
          </Link>
          <span className="block text-xs opacity-70">Надішліть його клієнтам, щоб вони могли записатися.</span>
        </div>
      )}

      {clients.length === 0 ? (
        <p className="text-zinc-500">У вас ще немає клієнтів. Надішліть посилання вище, щоб клієнти могли записатися.</p>
      ) : (
        <ul className="grid gap-4">
          {clients.map((client) => (
            <ClientCard key={client.id} client={client} timezone={trainer.timezone} />
          ))}
        </ul>
      )}
    </>
  );
}

export default function DashboardPage(props: PageProps<"/dashboard/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Link href="/" className="text-sm text-zinc-500 hover:text-emerald-600">
        ← На головну
      </Link>
      <div className="mt-4">
        <Suspense fallback={<p className="text-zinc-500">Завантаження кабінету…</p>}>
          <Dashboard params={props.params} />
        </Suspense>
      </div>
    </main>
  );
}
