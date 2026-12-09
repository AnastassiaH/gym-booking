import Link from "next/link";
import { Suspense } from "react";
import { BookingInfo } from "@/components/BookingInfo";
import { CancelBookingButton } from "@/components/CancelBookingButton";
import { getClientUpcoming } from "@/lib/data";
import { requireRole } from "@/lib/session";
import { formatDateTime } from "@/lib/time";

// Вкладка «Найближчі»: майбутні тренування з перенесенням і скасуванням
async function Upcoming({ searchParams }: { searchParams: PageProps<"/my">["searchParams"] }) {
  const session = await requireRole("client");
  const [upcoming, { moved }] = await Promise.all([getClientUpcoming(session.user.id), searchParams]);

  return (
    <>
      {moved && (
        <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          Тренування перенесено ✅
        </p>
      )}

      {upcoming.length === 0 ? (
        <p className="text-zinc-500">
          Запланованих тренувань немає.{" "}
          <Link href="/trainers" className="text-emerald-600 hover:underline">
            Записатися до тренера →
          </Link>
        </p>
      ) : (
        <ul className="grid gap-3">
          {upcoming.map((booking) => (
            <li key={booking.id} className="rounded-2xl border border-zinc-300 p-4 dark:border-zinc-700">
              <BookingInfo booking={booking} />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Link
                  href={`/my/reschedule/${booking.id}`}
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm transition hover:border-emerald-500 hover:text-emerald-600 dark:border-zinc-700"
                >
                  Перенести
                </Link>
                <CancelBookingButton
                  bookingId={booking.id}
                  label={formatDateTime(booking.startsAt, booking.timezone)}
                  trainerName={booking.trainerName}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-zinc-500">Скасовані тренування не списуються з пакета.</p>
    </>
  );
}

export default function UpcomingPage(props: PageProps<"/my">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
      <Upcoming searchParams={props.searchParams} />
    </Suspense>
  );
}
