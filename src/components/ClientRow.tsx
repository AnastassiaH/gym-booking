import Link from "next/link";
import type { DashboardClient } from "@/lib/trainer-dashboard";
import { formatDateTime } from "@/lib/time";
import { Avatar } from "./Avatar";

// Компактна картка клієнта в списку — уся картка є посиланням на сторінку клієнта
export function ClientRow({ client, slug, timezone }: { client: DashboardClient; slug: string; timezone: string }) {
  const pkg = client.activePackage;

  return (
    <li>
      <Link
        href={`/dashboard/${slug}/clients/${client.id}`}
        className="flex items-center gap-4 rounded-2xl border border-zinc-200 p-4 transition hover:border-emerald-500 dark:border-zinc-800"
      >
        <Avatar name={client.name} image={client.image} size={44} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {client.name}
            {client.isOffline && <span className="text-xs font-normal text-zinc-500">· без акаунта</span>}
            {!client.isOffline && !client.selfBooking && (
              <span className="text-xs font-normal text-zinc-500">· записуєте ви</span>
            )}
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            Наступне: {client.nextSession ? formatDateTime(client.nextSession, timezone) : "не заплановано"}
          </p>
          <p className="text-sm text-zinc-500">
            {pkg ? `Пакет: залишилось ${pkg.remaining} з ${pkg.totalSessions}` : "Без пакета"}
            {pkg && pkg.paymentStatus === "unpaid" && <span className="text-amber-700 dark:text-amber-400"> · не оплачено</span>}
            {client.paymentPending && <span className="text-sky-700 dark:text-sky-400"> · повідомив(ла) про оплату</span>}
          </p>
        </div>
        <span aria-hidden="true" className="text-xl text-zinc-400">
          ›
        </span>
      </Link>
    </li>
  );
}
