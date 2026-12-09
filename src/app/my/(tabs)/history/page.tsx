import { Suspense } from "react";
import { BookingInfo } from "@/components/BookingInfo";
import { getClientHistory } from "@/lib/data";
import { requireRole } from "@/lib/session";

// Вкладка «Історія»: минулі та скасовані тренування (останні 30)
async function History() {
  const session = await requireRole("client");
  const history = await getClientHistory(session.user.id);

  if (history.length === 0) {
    return <p className="text-zinc-500">Тут з’являться минулі та скасовані тренування.</p>;
  }

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {history.map((booking) => (
        <li key={booking.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <BookingInfo booking={booking} compact />
          {booking.status === "cancelled" ? (
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-500 dark:bg-zinc-800">Скасовано</span>
          ) : (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              Відбулося
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
      <History />
    </Suspense>
  );
}
