import Link from "next/link";
import type { TrainerBooking } from "@/lib/trainer-dashboard";
import { formatDateTime, formatTime } from "@/lib/time";
import { Avatar } from "./Avatar";
import { TrainerBookingActions } from "./TrainerBookingActions";

type TrainerBookingRowProps = {
  booking: TrainerBooking;
  timezone: string;
  slug: string;
  // "time" — у розкладі, згрупованому по днях; "datetime" — у списках без групування
  show: "time" | "datetime";
  withClient?: boolean; // на сторінці клієнта ім'я не потрібне
  withActions?: boolean; // кнопки «Перенести» / «Скасувати» для майбутніх записів
};

// Один запис у розкладі чи історії тренера
export function TrainerBookingRow({
  booking,
  timezone,
  slug,
  show,
  withClient = true,
  withActions = false,
}: TrainerBookingRowProps) {
  const isPast = booking.startsAt < new Date();
  const canChange = withActions && !isPast && booking.status === "booked";

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
      <span className={show === "time" ? "w-14 font-semibold tabular-nums" : "min-w-40 text-sm font-medium capitalize"}>
        {show === "time" ? formatTime(booking.startsAt, timezone) : formatDateTime(booking.startsAt, timezone)}
      </span>

      {withClient && (
        <Link
          href={`/dashboard/${slug}/clients/${booking.clientId}`}
          className="flex items-center gap-2 font-medium hover:text-emerald-600 hover:underline"
        >
          <Avatar name={booking.clientName} image={booking.clientImage} size={24} />
          {booking.clientName}
        </Link>
      )}

      <span className="text-sm text-zinc-500">{booking.packageId ? "з пакета" : "разове"}</span>

      {canChange && (
        <TrainerBookingActions
          slug={slug}
          bookingId={booking.id}
          clientName={booking.clientName}
          label={formatDateTime(booking.startsAt, timezone)}
        />
      )}

      {booking.status === "cancelled" ? (
        <Badge tone="muted">Скасовано</Badge>
      ) : (
        isPast && <Badge tone="success">Відбулося</Badge>
      )}
    </li>
  );
}

function Badge({ tone, children }: { tone: "muted" | "success"; children: React.ReactNode }) {
  return (
    <span
      className={`ml-auto rounded-full px-2 py-0.5 text-xs ${
        tone === "muted"
          ? "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
      }`}
    >
      {children}
    </span>
  );
}
