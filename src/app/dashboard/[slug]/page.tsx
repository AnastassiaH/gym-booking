import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ClientCard } from "@/components/ClientCard";
import { getTrainerDashboard } from "@/lib/data";

// Кабінет тренера. Поки без авторизації — у демо-режимі доступний за адресою
// /dashboard/olena. Після підключення входу тренер бачитиме лише свій кабінет.
async function Dashboard({ params }: { params: PageProps<"/dashboard/[slug]">["params"] }) {
  const { slug } = await params;
  const data = await getTrainerDashboard(slug);

  if (!data) notFound();

  const { trainer, clients } = data;

  return (
    <>
      <h1 className="text-3xl font-bold">Кабінет: {trainer.name}</h1>
      <p className="mt-2 mb-8 text-zinc-500">
        {trainer.specialization} · тренування {trainer.slotDurationMinutes} хв ·{" "}
        клієнтів: {clients.length}
      </p>

      {clients.length === 0 ? (
        <p className="text-zinc-500">У вас ще немає клієнтів.</p>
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
        ← Усі тренери
      </Link>
      <div className="mt-4">
        <Suspense fallback={<p className="text-zinc-500">Завантаження кабінету…</p>}>
          <Dashboard params={props.params} />
        </Suspense>
      </div>
    </main>
  );
}
