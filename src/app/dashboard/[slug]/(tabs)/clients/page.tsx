import { Suspense } from "react";
import { ClientRow } from "@/components/ClientRow";
import { getTrainerClients, requireTrainerAccess } from "@/lib/trainer-dashboard";

// Вкладка «Клієнти»: компактний список, кожен клієнт веде на свою сторінку
async function Clients({ params }: { params: PageProps<"/dashboard/[slug]/clients">["params"] }) {
  const { slug } = await params;
  const { trainer } = await requireTrainerAccess(slug);
  const clients = await getTrainerClients(trainer);

  if (clients.length === 0) {
    return <p className="text-zinc-500">У вас ще немає клієнтів. Вони з’являться після першого запису.</p>;
  }

  return (
    <>
      <p className="mb-4 text-sm text-zinc-500">Клієнтів: {clients.length}</p>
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
