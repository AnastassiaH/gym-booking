import { Suspense } from "react";
import { TrainerBookingRow } from "@/components/TrainerBookingRow";
import { getTrainerHistory, requireTrainerAccess } from "@/lib/trainer-dashboard";

// Вкладка «Історія»: минулі та скасовані тренування всіх клієнтів
async function History({ params }: { params: PageProps<"/dashboard/[slug]/history">["params"] }) {
  const { slug } = await params;
  const { trainer } = await requireTrainerAccess(slug);
  const history = await getTrainerHistory(trainer.id);

  if (history.length === 0) {
    return <p className="text-zinc-500">Тут з’являться минулі та скасовані тренування.</p>;
  }

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {history.map((booking) => (
        <TrainerBookingRow key={booking.id} booking={booking} timezone={trainer.timezone} slug={trainer.slug} show="datetime" />
      ))}
    </ul>
  );
}

export default function HistoryPage(props: PageProps<"/dashboard/[slug]/history">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження історії…</p>}>
      <History params={props.params} />
    </Suspense>
  );
}
