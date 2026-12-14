import Link from "next/link";
import { Suspense } from "react";
import { ClientNoteForm } from "@/components/ClientNoteForm";
import { ClientSummary } from "@/components/ClientSummary";
import { SelfBookingToggle } from "@/components/SelfBookingToggle";
import { ClientDurationForm } from "@/components/settings/ClientDurationForm";
import { TrainerBookingRow } from "@/components/TrainerBookingRow";
import { getTrainerSchedule, requireTrainerClient } from "@/lib/trainer-dashboard";

// Вкладка «Огляд»: коротко про клієнта, найближчі тренування, нотатка й налаштування
async function Overview({ params, searchParams }: PageProps<"/dashboard/[slug]/clients/[clientId]">) {
  const [{ slug, clientId }, { booked }] = await Promise.all([params, searchParams]);
  const { trainer, client } = await requireTrainerClient(slug, clientId);
  const upcoming = await getTrainerSchedule(trainer.id, client.id);

  return (
    <div className="space-y-10">
      {booked && (
        <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          Клієнта записано на тренування ✅
        </p>
      )}

      <ClientSummary client={client} timezone={trainer.timezone} />

      <section>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Заплановані тренування</h2>
          <Link
            href={`/dashboard/${trainer.slug}/clients/${client.id}/book`}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
          >
            Записати на тренування
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="text-zinc-500">Немає запланованих тренувань.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {upcoming.map((booking) => (
              <TrainerBookingRow
                key={booking.id}
                booking={booking}
                timezone={trainer.timezone}
                slug={trainer.slug}
                show="datetime"
                withClient={false}
                withActions
              />
            ))}
          </ul>
        )}
      </section>

      <ClientNoteForm slug={trainer.slug} clientId={client.id} note={client.note} />

      <section className="space-y-6">
        <h2 className="text-xl font-semibold">Налаштування клієнта</h2>
        {!client.isOffline && (
          <SelfBookingToggle slug={trainer.slug} clientId={client.id} enabled={client.selfBooking} />
        )}
        <ClientDurationForm
          slug={trainer.slug}
          clientId={client.id}
          current={client.sessionDurationMinutes}
          trainerDefault={trainer.slotDurationMinutes}
        />
      </section>
    </div>
  );
}

export default function ClientOverviewPage(props: PageProps<"/dashboard/[slug]/clients/[clientId]">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
      <Overview {...props} />
    </Suspense>
  );
}
