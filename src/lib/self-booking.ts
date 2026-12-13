// Чи дозволив тренер клієнту записуватися самому (лише сервер)
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { trainerClients } from "@/db/schema";

// Новий клієнт (ще не пов'язаний з тренером) записуватися може — обмеження ставить тренер пізніше
export async function canSelfBook(trainerId: string, clientId: string) {
  const [row] = await db
    .select({ selfBooking: trainerClients.selfBooking })
    .from(trainerClients)
    .where(and(eq(trainerClients.trainerId, trainerId), eq(trainerClients.clientId, clientId)));
  return row?.selfBooking ?? true;
}
