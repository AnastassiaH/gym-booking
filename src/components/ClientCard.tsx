import type { DashboardClient } from "@/lib/data";
import { formatDate, formatDateTime } from "@/lib/time";

type ClientCardProps = {
  client: DashboardClient;
  timezone: string;
};

export function ClientCard({ client, timezone }: ClientCardProps) {
  const pkg = client.activePackage;

  return (
    <li className="rounded-2xl border border-zinc-300 p-5 dark:border-zinc-700">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold">{client.name}</h3>
        {client.phone && <span className="text-sm text-zinc-500">{client.phone}</span>}
      </div>
      {client.note && <p className="mt-1 text-sm text-zinc-500">📝 {client.note}</p>}

      <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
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
            {!pkg.isPaid && <p className="mt-1 text-amber-600">⚠️ Пакет ще не оплачено</p>}
          </>
        ) : (
          <p className="text-zinc-500">Без пакета · оплата за кожне тренування</p>
        )}
      </div>
    </li>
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
