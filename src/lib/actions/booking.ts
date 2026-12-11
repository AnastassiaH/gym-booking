"use server";

import { and, count, eq, gte, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { bookings, packages, trainerClients, trainerProfiles } from "@/db/schema";
import { getClientDuration, isSlotAvailable } from "@/lib/availability";
import { isSlotTakenError } from "@/lib/db-errors";
import { getSession } from "@/lib/session";
import { formatDateTime, todayInTimezone } from "@/lib/time";

export type BookingState = { status: "idle" | "success" | "error"; message: string };

export async function bookSlot(_prev: BookingState, formData: FormData): Promise<BookingState> {
  // 1. Хто записується? Записуватися можуть лише клієнти
  const session = await getSession();
  if (!session) return { status: "error", message: "Увійдіть, щоб записатися" };
  if (session.user.role !== "client") {
    return { status: "error", message: "Записуватися можуть лише клієнти" };
  }
  const clientId = session.user.id;

  // 2. Тренер і бажаний час
  const slug = String(formData.get("slug") ?? "");
  const startsAt = new Date(String(formData.get("startsAt") ?? ""));
  if (Number.isNaN(startsAt.getTime())) return { status: "error", message: "Некоректний час" };

  const [trainer] = await db.select().from(trainerProfiles).where(eq(trainerProfiles.slug, slug));
  if (!trainer) return { status: "error", message: "Тренера не знайдено" };

  // 3. Перевіряємо на СЕРВЕРІ, що цей слот справді існує і вільний — з урахуванням
  //    тривалості саме цього клієнта. Дані з форми можна підробити, тому довіряти браузеру не можна.
  const durationMinutes = await getClientDuration(trainer, clientId);
  if (!(await isSlotAvailable(trainer, startsAt, { durationMinutes }))) {
    return { status: "error", message: "Цей час уже недоступний. Оберіть інший" };
  }

  const today = todayInTimezone(trainer.timezone);

  // 4. Активний пакет клієнта в цього тренера (якщо є) — з нього спишеться тренування
  const activePackages = await db
    .select({ id: packages.id, total: packages.totalSessions, used: count(bookings.id) })
    .from(packages)
    .leftJoin(bookings, and(eq(bookings.packageId, packages.id), eq(bookings.status, "booked")))
    .where(
      and(
        eq(packages.trainerId, trainer.id),
        eq(packages.clientId, clientId),
        or(isNull(packages.validUntil), gte(packages.validUntil, today)),
      ),
    )
    .groupBy(packages.id);
  const packageId = activePackages.find((p) => p.used < p.total)?.id ?? null;

  // 5. Зберігаємо запис
  try {
    // Клієнт стає клієнтом цього тренера (якщо ще не був)
    await db.insert(trainerClients).values({ trainerId: trainer.id, clientId }).onConflictDoNothing();
    await db.insert(bookings).values({
      trainerId: trainer.id,
      clientId,
      packageId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + durationMinutes * 60_000),
    });
  } catch (error) {
    // Race condition: між перевіркою і записом хтось устиг зайняти цей час.
    // База не дала створити запис: унікальний індекс або exclusion constraint (перетин у часі).
    if (isSlotTakenError(error)) {
      return { status: "error", message: "Цей час щойно зайняли. Оберіть інший" };
    }
    throw error;
  }

  return {
    status: "success",
    message: `Ви записані на ${formatDateTime(startsAt, trainer.timezone)}${packageId ? " (з вашого пакета)" : ""}`,
  };
}
