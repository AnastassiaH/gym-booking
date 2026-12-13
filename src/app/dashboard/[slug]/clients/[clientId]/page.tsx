import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/Avatar";
import { BackLink } from "@/components/BackLink";
import { ClientNoteForm } from "@/components/ClientNoteForm";
import { ClientSummary } from "@/components/ClientSummary";
import { SelfBookingToggle } from "@/components/SelfBookingToggle";
import { ClientDurationForm } from "@/components/settings/ClientDurationForm";
import { TrainerBookingRow } from "@/components/TrainerBookingRow";
import { getTrainerClientDetails, isPackageActive, requireTrainerAccess } from "@/lib/trainer-dashboard";
import { formatDate, todayInTimezone } from "@/lib/time";

type Params = PageProps<"/dashboard/[slug]/clients/[clientId]">["params"];

// Сторінка одного клієнта в кабінеті тренера
async function ClientDetails({ params, searchParams }: PageProps<"/dashboard/[slug]/clients/[clientId]">) {
  const [{ slug, clientId }, { booked }] = await Promise.all([params, searchParams]);
  const { trainer } = await requireTrainerAccess(slug);
  const data = await getTrainerClientDetails(trainer, clientId);
  if (!data) notFound();

  const { client, packages, upcoming, history } = data;
  const today = todayInTimezone(trainer.timezone);
  const rowProps = { timezone: trainer.timezone, slug: trainer.slug, show: "datetime", withClient: false } as const;

  return (
    <div className="space-y-10">
      {booked && (
        <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          Клієнта записано на тренування ✅
        </p>
      )}
      <header className="flex items-start gap-4">
        <Avatar name={client.name} image={client.image} size={72} />
        <div>
          <h1 className="flex flex-wrap items-center gap-3 text-3xl font-bold">
            {client.name}
            {client.isOffline && (
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-normal text-zinc-500 dark:bg-zinc-800">
                без акаунта
              </span>
            )}
          </h1>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {client.phone && (
              <a href={`tel:${client.phone}`} className="text-emerald-600 hover:underline">
                {client.phone}
              </a>
            )}
            {/* У клієнта без акаунта лише технічна адреса — не показуємо її */}
            {!client.isOffline && (
              <a href={`mailto:${client.email}`} className="text-emerald-600 hover:underline">
                {client.email}
              </a>
            )}
          </p>
        </div>
      </header>

      <ClientSummary client={client} timezone={trainer.timezone} />

      <ClientNoteForm slug={trainer.slug} clientId={client.id} note={client.note} />

      {!client.isOffline && (
        <SelfBookingToggle slug={trainer.slug} clientId={client.id} enabled={client.selfBooking} />
      )}

      <ClientDurationForm
        slug={trainer.slug}
        clientId={client.id}
        current={client.sessionDurationMinutes}
        trainerDefault={trainer.slotDurationMinutes}
      />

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
              <TrainerBookingRow key={booking.id} booking={booking} {...rowProps} withActions />
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-xl font-semibold">Пакети</h2>
        {packages.length === 0 ? (
          <p className="text-zinc-500">Пакетів немає — оплата за кожне тренування.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {packages.map((pkg) => {
              const active = isPackageActive(pkg, today);
              return (
                <li key={pkg.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
                  <span className="font-medium">
                    {pkg.totalSessions} тренувань{pkg.priceUah !== null && ` · ${pkg.priceUah} грн`}
                  </span>
                  <span className="text-zinc-500">
                    з {formatDate(pkg.validFrom)}
                    {pkg.validUntil ? ` до ${formatDate(pkg.validUntil)}` : " · без терміну"}
                  </span>
                  <span>
                    використано {pkg.used} з {pkg.totalSessions}
                  </span>
                  {!pkg.isPaid && <span className="text-amber-600">не оплачено</span>}
                  <span
                    className={`ml-auto rounded-full px-2 py-0.5 text-xs ${
                      active
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
                    }`}
                  >
                    {active ? "Активний" : "Завершений"}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-xl font-semibold">Історія</h2>
        {history.length === 0 ? (
          <p className="text-zinc-500">Ще не було тренувань.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {history.map((booking) => (
              <TrainerBookingRow key={booking.id} booking={booking} {...rowProps} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// Посилання "назад" залежить від slug, тому теж читає params (у Suspense)
async function Back({ params }: { params: Params }) {
  const { slug } = await params;
  return <BackLink href={`/dashboard/${slug}/clients`}>Клієнти</BackLink>;
}

export default function ClientPage(props: PageProps<"/dashboard/[slug]/clients/[clientId]">) {
  return (
    <>
      <Suspense fallback={<div className="h-14" />}>
        <Back params={props.params} />
      </Suspense>
      <main className="mx-auto w-full max-w-3xl px-6 pt-6 pb-12">
        <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
          <ClientDetails params={props.params} searchParams={props.searchParams} />
        </Suspense>
      </main>
    </>
  );
}
