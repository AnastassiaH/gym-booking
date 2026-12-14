import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/BackLink";
import { SlotPicker } from "@/components/SlotPicker";
import { trainerBookForClient } from "@/lib/actions/trainer-bookings";
import { formatDuration } from "@/lib/schedule";
import { getTrainerBookingForm, requireTrainerAccess } from "@/lib/trainer-dashboard";

type Params = PageProps<"/dashboard/[slug]/clients/[clientId]/book">["params"];

// Тренер записує клієнта на тренування
async function Book({ params }: { params: Params }) {
  const { slug, clientId } = await params;
  const { trainer } = await requireTrainerAccess(slug);
  const data = await getTrainerBookingForm(trainer, clientId);
  if (!data) notFound();

  return (
    <>
      <h1 className="font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">Записати на тренування</h1>
      <p className="mt-2 mb-8 text-zinc-500">
        {data.clientName} · тренування {formatDuration(data.durationMinutes)}. Оберіть час:
      </p>
      <SlotPicker
        slug={trainer.slug}
        trainerName={data.clientName}
        personLabel="Клієнт"
        days={data.days}
        viewer="client"
        bookAction={trainerBookForClient}
        hiddenFields={{ clientId }}
      />
    </>
  );
}

async function Back({ params }: { params: Params }) {
  const { slug, clientId } = await params;
  return <BackLink href={`/dashboard/${slug}/clients/${clientId}`}>До клієнта</BackLink>;
}

export default function TrainerBookPage(props: PageProps<"/dashboard/[slug]/clients/[clientId]/book">) {
  return (
    <>
      <Suspense fallback={<div className="h-14" />}>
        <Back params={props.params} />
      </Suspense>
      <main className="mx-auto w-full max-w-3xl px-6 pt-6 pb-12">
        <Suspense fallback={<p className="text-zinc-500">Завантаження вільного часу…</p>}>
          <Book params={props.params} />
        </Suspense>
      </main>
    </>
  );
}
