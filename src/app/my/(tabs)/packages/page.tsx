import { Suspense } from "react";
import { PaymentBadge } from "@/components/packages/PaymentBadge";
import { ReportPaymentButton } from "@/components/packages/ReportPaymentButton";
import { getClientPackages } from "@/lib/data";
import { requireRole } from "@/lib/session";
import { formatDate } from "@/lib/time";

// Вкладка «Пакети»: активні пакети і скільки тренувань залишилось
async function Packages() {
  const session = await requireRole("client");
  const packages = await getClientPackages(session.user.id);

  if (packages.length === 0) {
    return <p className="text-zinc-500">Пакетів немає — оплата за кожне тренування.</p>;
  }

  return (
    <ul className="grid gap-3">
      {packages.map((pkg) => (
        <li key={pkg.id} className="rounded-2xl border border-zinc-300 p-4 dark:border-zinc-700">
          <p className="font-medium">
            Тренер: {pkg.trainerName}
            {pkg.remaining <= 0 && <span className="ml-2 text-xs font-normal text-zinc-500">(тренування використано)</span>}
          </p>
          <p className="mt-1 text-sm">
            Залишилось <b>{pkg.remaining}</b> з {pkg.totalSessions} тренувань
            {pkg.validUntil ? ` · діє до ${formatDate(pkg.validUntil)}` : " · без терміну"}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${Math.min(100, Math.round((pkg.used / pkg.totalSessions) * 100))}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-zinc-500">Враховано і вже заплановані тренування</p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <PaymentBadge status={pkg.paymentStatus} />
            {pkg.priceUah !== null && <span className="text-zinc-500">{pkg.priceUah} грн</span>}
          </div>
          {pkg.paymentStatus === "unpaid" && <ReportPaymentButton packageId={pkg.id} />}
          {pkg.paymentStatus === "pending" && (
            <p className="mt-2 text-xs text-zinc-500">Ви повідомили про оплату — чекаємо, поки тренер підтвердить.</p>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function PackagesPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
      <Packages />
    </Suspense>
  );
}
