// Пакети тренувань (лише сервер)
import { and, count, eq, gte, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { bookings, packages } from "@/db/schema";

// Активний пакет клієнта в тренера, з якого можна списати ще одне тренування (або null — разове)
export async function findActivePackageId(trainerId: string, clientId: string, today: string) {
  const rows = await db
    .select({ id: packages.id, total: packages.totalSessions, used: count(bookings.id) })
    .from(packages)
    .leftJoin(bookings, and(eq(bookings.packageId, packages.id), eq(bookings.status, "booked")))
    .where(
      and(
        eq(packages.trainerId, trainerId),
        eq(packages.clientId, clientId),
        or(isNull(packages.validUntil), gte(packages.validUntil, today)),
      ),
    )
    .groupBy(packages.id);
  return rows.find((p) => p.used < p.total)?.id ?? null;
}
