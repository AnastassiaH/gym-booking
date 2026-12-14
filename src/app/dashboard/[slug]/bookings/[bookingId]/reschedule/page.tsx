import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/BackLink";
import { SlotPicker } from "@/components/SlotPicker";
import { trainerRescheduleBooking } from "@/lib/actions/trainer-bookings";
import { formatDateTime } from "@/lib/time";
import { getTrainerBookingForReschedule, requireTrainerAccess } from "@/lib/trainer-dashboard";

type Params = PageProps<"/dashboard/[slug]/bookings/[bookingId]/reschedule">["params"];

// Тренер переносить тренування клієнта на інший вільний час
async function Reschedule({ params }: { params: Params }) {
  const { slug, bookingId } = await params;
  const { trainer } = await requireTrainerAccess(slug);
  const data = await getTrainerBookingForReschedule(trainer, bookingId);
  if (!data) notFound();

  return (
    <>
      <h1 className="font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">Перенести тренування</h1>
      <p className="mt-2 mb-8 text-zinc-500">
        {data.clientName} · зараз:{" "}
        <b className="text-zinc-900 dark:text-zinc-100">{formatDateTime(data.booking.startsAt, trainer.timezone)}</b>.
        Оберіть новий час — клієнт отримає лист.
      </p>
      {/* Серверну дію можна передати в клієнтський компонент як пропс */}
      <SlotPicker
        slug={trainer.slug}
        trainerName={data.clientName}
        personLabel="Клієнт"
        days={data.days}
        viewer="client"
        rescheduleBookingId={data.booking.id}
        rescheduleAction={trainerRescheduleBooking}
      />
    </>
  );
}

async function Back({ params }: { params: Params }) {
  const { slug } = await params;
  return <BackLink href={`/dashboard/${slug}`}>Розклад</BackLink>;
}

export default function TrainerReschedulePage(props: PageProps<"/dashboard/[slug]/bookings/[bookingId]/reschedule">) {
  return (
    <>
      <Suspense fallback={<div className="h-14" />}>
        <Back params={props.params} />
      </Suspense>
      <main className="mx-auto w-full max-w-3xl px-6 pt-6 pb-12">
        <Suspense fallback={<p className="text-zinc-500">Завантаження вільного часу…</p>}>
          <Reschedule params={props.params} />
        </Suspense>
      </main>
    </>
  );
}
