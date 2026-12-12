// Перевірка прав для серверних дій тренера (без "use server": це не дія, а допоміжна функція).
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { trainerProfiles } from "@/db/schema";
import { getSession, isAdmin } from "./session";

// Змінювати дані тренера може лише сам тренер (або адмін). Перевіряємо в КОЖНІЙ дії:
// серверна дія — публічний ендпоінт, її можна викликати в обхід інтерфейсу.
export async function findEditableTrainer(slug: string) {
  const session = await getSession();
  if (!session) return null;
  const [trainer] = await db.select().from(trainerProfiles).where(eq(trainerProfiles.slug, slug));
  if (!trainer) return null;
  if (trainer.userId !== session.user.id && !isAdmin(session.user.role)) return null;
  return trainer;
}
