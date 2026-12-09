import Link from "next/link";
import type { ClientBooking } from "@/lib/data";
import { formatDateTime } from "@/lib/time";

// Дата, тренер і тип оплати одного запису клієнта
export function BookingInfo({ booking, compact = false }: { booking: ClientBooking; compact?: boolean }) {
  return (
    <div>
      <p className={compact ? "text-sm font-medium capitalize" : "font-semibold capitalize"}>
        {formatDateTime(booking.startsAt, booking.timezone)}
      </p>
      <p className="text-sm text-zinc-500">
        <Link href={`/t/${booking.trainerSlug}`} className="hover:text-emerald-600 hover:underline">
          {booking.trainerName}
        </Link>
        {" · "}
        {booking.packageId ? "з пакета" : "разове"}
      </p>
    </div>
  );
}
