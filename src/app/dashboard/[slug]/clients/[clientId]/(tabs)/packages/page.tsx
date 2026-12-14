import { Suspense } from "react";
import { AddPackageForm } from "@/components/packages/AddPackageForm";
import { PaymentBadge } from "@/components/packages/PaymentBadge";
import { TrainerPaymentActions } from "@/components/packages/TrainerPaymentActions";
import { getTrainerPackages, isPackageActive, requireTrainerClient } from "@/lib/trainer-dashboard";
import { formatDate, todayInTimezone } from "@/lib/time";

// Вкладка «Пакети»: додати пакет і керувати оплатами
async function Packages({ params }: PageProps<"/dashboard/[slug]/clients/[clientId]/packages">) {
  const { slug, clientId } = await params;
  const { trainer, client } = await requireTrainerClient(slug, clientId);
  const packages = await getTrainerPackages(trainer.id, client.id);
  const today = todayInTimezone(trainer.timezone);

  return (
    <div className="space-y-4">
      <AddPackageForm slug={trainer.slug} clientId={client.id} today={today} />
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
                <PaymentBadge status={pkg.paymentStatus} />
                <span
                  className={`ml-auto rounded-full px-2 py-0.5 text-xs ${
                    active
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
                  }`}
                >
                  {active ? "Активний" : "Завершений"}
                </span>
                <div className="w-full">
                  <TrainerPaymentActions slug={trainer.slug} packageId={pkg.id} status={pkg.paymentStatus} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function ClientPackagesPage(props: PageProps<"/dashboard/[slug]/clients/[clientId]/packages">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
      <Packages {...props} />
    </Suspense>
  );
}
