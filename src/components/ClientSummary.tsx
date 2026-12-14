import type { DashboardClient } from "@/lib/trainer-dashboard";
import { formatDate, formatDateTime } from "@/lib/time";
import { PaymentBadge } from "./packages/PaymentBadge";

type ClientSummaryProps = {
  client: DashboardClient;
  timezone: string;
};

// Підсумок по клієнту: статистика, наступне тренування, активний пакет
export function ClientSummary({ client, timezone }: ClientSummaryProps) {
  const pkg = client.activePackage;

  return (
    <div>
      <dl className="grid grid-cols-3 gap-3 text-center">
        <Stat label="Цього місяця" value={client.attendedThisMonth} />
        <Stat label="Усього" value={client.attendedTotal} />
        <Stat label="Заплановано" value={client.upcoming} />
      </dl>

      <p className="mt-4 text-sm">
        Наступне тренування:{" "}
        <b>{client.nextSession ? formatDateTime(client.nextSession, timezone) : "не заплановано"}</b>
      </p>

      <div className="mt-3 rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-800">
        {pkg ? (
          <>
            <p>
              Пакет: залишилось <b>{pkg.remaining}</b> з {pkg.totalSessions}
              {pkg.validUntil ? ` · діє до ${formatDate(pkg.validUntil)}` : " · без терміну"}
            </p>
            <ProgressBar used={pkg.used} total={pkg.totalSessions} />
            {pkg.paymentStatus !== "paid" && (
              <div className="mt-2">
                <PaymentBadge status={pkg.paymentStatus} />
              </div>
            )}
          </>
        ) : (
          <p className="text-zinc-500">Без пакета · оплата за кожне тренування</p>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-zinc-100 py-2 dark:bg-zinc-800">
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="text-xl font-bold">{value}</dd>
    </div>
  );
}

function ProgressBar({ used, total }: { used: number; total: number }) {
  const percent = Math.min(100, Math.round((used / total) * 100));
  return (
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-300 dark:bg-zinc-700">
      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${percent}%` }} />
    </div>
  );
}
