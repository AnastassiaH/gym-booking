import { Suspense } from "react";
import { TrainerBookingRow } from "@/components/TrainerBookingRow";
import { getTrainerHistory, requireTrainerClient } from "@/lib/trainer-dashboard";

// Вкладка «Історія»: минулі й скасовані тренування клієнта
async function History({ params }: PageProps<"/dashboard/[slug]/clients/[clientId]/history">) {
  const { slug, clientId } = await params;
  const { trainer, client } = await requireTrainerClient(slug, clientId);
  const history = await getTrainerHistory(trainer.id, client.id);

  if (history.length === 0) return <p className="text-zinc-500">Ще не було тренувань.</p>;

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {history.map((booking) => (
        <TrainerBookingRow
          key={booking.id}
          booking={booking}
          timezone={trainer.timezone}
          slug={trainer.slug}
          show="datetime"
          withClient={false}
        />
      ))}
    </ul>
  );
}

export default function ClientHistoryPage(props: PageProps<"/dashboard/[slug]/clients/[clientId]/history">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
      <History {...props} />
    </Suspense>
  );
}
