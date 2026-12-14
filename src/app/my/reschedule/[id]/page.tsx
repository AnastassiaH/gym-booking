import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/BackLink";
import { SlotPicker } from "@/components/SlotPicker";
import { getBookingForReschedule } from "@/lib/data";
import { requireRole } from "@/lib/session";
import { formatDateTime } from "@/lib/time";

// Перенесення: вибір іншого вільного часу того самого тренера
async function Reschedule({ params }: { params: PageProps<"/my/reschedule/[id]">["params"] }) {
  const session = await requireRole("client");
  const { id } = await params;
  const data = await getBookingForReschedule(id, session.user.id);

  // Чужий, скасований чи минулий запис — для клієнта його "не існує"
  if (!data) notFound();

  const { booking, trainer, trainerName, days } = data;

  return (
    <>
      <h1 className="font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">Перенести тренування</h1>
      <p className="mt-2 mb-8 text-zinc-500">
        {trainerName} · зараз:{" "}
        <b className="text-zinc-900 dark:text-zinc-100">{formatDateTime(booking.startsAt, trainer.timezone)}</b>.
        Оберіть новий час:
      </p>
      <SlotPicker
        slug={trainer.slug}
        trainerName={trainerName}
        days={days}
        viewer="client"
        rescheduleBookingId={booking.id}
      />
    </>
  );
}

export default function ReschedulePage(props: PageProps<"/my/reschedule/[id]">) {
  return (
    <>
      <BackLink href="/my">Мої тренування</BackLink>
      <main className="mx-auto w-full max-w-3xl px-6 pt-6 pb-12">
        <Suspense fallback={<p className="text-zinc-500">Завантаження вільного часу…</p>}>
          <Reschedule params={props.params} />
        </Suspense>
      </main>
    </>
  );
}
