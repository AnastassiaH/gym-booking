import Link from "next/link";
import type { ClientBooking } from "@/lib/data";
import { Avatar } from "./Avatar";
import { formatDateTime } from "@/lib/time";

// Дата, тренер і тип оплати одного запису клієнта
export function BookingInfo({ booking, compact = false }: { booking: ClientBooking; compact?: boolean }) {
  return (
    <div>
      <p className={compact ? "text-sm font-medium capitalize" : "font-semibold capitalize"}>
        {formatDateTime(booking.startsAt, booking.timezone)}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-500">
        <Avatar name={booking.trainerName} image={booking.trainerImage} size={20} />
        <Link href={`/t/${booking.trainerSlug}`} className="hover:text-emerald-600 hover:underline">
          {booking.trainerName}
        </Link>
        {" · "}
        {booking.packageId ? "з пакета" : "разове"}
      </p>
    </div>
  );
}
