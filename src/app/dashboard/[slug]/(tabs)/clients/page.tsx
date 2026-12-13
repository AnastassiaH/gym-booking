import Link from "next/link";
import { Suspense } from "react";
import { ClientRow } from "@/components/ClientRow";
import { getTrainerClients, requireTrainerAccess } from "@/lib/trainer-dashboard";

// Вкладка «Клієнти»: компактний список, кожен клієнт веде на свою сторінку
async function Clients({ params }: { params: PageProps<"/dashboard/[slug]/clients">["params"] }) {
  const { slug } = await params;
  const { trainer } = await requireTrainerAccess(slug);
  const clients = await getTrainerClients(trainer);

  const addButton = (
    <Link
      href={`/dashboard/${trainer.slug}/clients/new`}
      className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm transition hover:border-emerald-500 dark:border-zinc-700"
    >
      + Додати клієнта
    </Link>
  );

  if (clients.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-zinc-500">
          У вас ще немає клієнтів. Вони з’являться після першого запису — або додайте клієнта, який записується не через сайт.
        </p>
        {addButton}
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-500">Клієнтів: {clients.length}</p>
        {addButton}
      </div>
      <ul className="grid gap-3">
        {clients.map((client) => (
          <ClientRow key={client.id} client={client} slug={trainer.slug} timezone={trainer.timezone} />
        ))}
      </ul>
    </>
  );
}

export default function ClientsPage(props: PageProps<"/dashboard/[slug]/clients">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження клієнтів…</p>}>
      <Clients params={props.params} />
    </Suspense>
  );
}
