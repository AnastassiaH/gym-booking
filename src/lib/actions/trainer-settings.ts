"use server";

import { and, eq, gte, lte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { bookings, timeOff, trainerClients, trainerProfiles, workingHours } from "@/db/schema";
import { durationSchema, intervalsSchema, stepSchema } from "@/lib/schedule";
import { getSession, isAdmin } from "@/lib/session";
import { todayInTimezone, zonedDateTime, addDays } from "@/lib/time";

export type SettingsState = { status: "idle" | "success" | "error"; message: string };

const error = (message: string): SettingsState => ({ status: "error", message });

// Змінювати налаштування може лише сам тренер (або адмін). Перевіряємо в КОЖНІЙ дії:
// серверна дія — публічний ендпоінт, її можна викликати в обхід інтерфейсу.
async function findEditableTrainer(slug: string) {
  const session = await getSession();
  if (!session) return null;
  const [trainer] = await db.select().from(trainerProfiles).where(eq(trainerProfiles.slug, slug));
  if (!trainer) return null;
  if (trainer.userId !== session.user.id && !isAdmin(session.user.role)) return null;
  return trainer;
}

function revalidateTrainer(slug: string) {
  revalidatePath(`/dashboard/${slug}`, "layout"); // кабінет з усіма вкладками
  revalidatePath(`/t/${slug}`); // публічна сторінка запису
}

const settingsSchema = z.object({
  specialization: z.string().trim().max(100, "Спеціалізація задовга"),
  slotDurationMinutes: durationSchema,
  slotStepMinutes: stepSchema,
  isPublic: z.boolean(),
  intervals: intervalsSchema,
});

// Профіль тренування і тижневий графік. Існуючі записи клієнтів не змінюються.
export async function updateTrainerSettings(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const slug = String(formData.get("slug") ?? "");
  const trainer = await findEditableTrainer(slug);
  if (!trainer) return error("Немає доступу до налаштувань цього тренера");

  let intervals: unknown;
  try {
    intervals = JSON.parse(String(formData.get("schedule") ?? "[]"));
  } catch {
    return error("Некоректні дані графіка");
  }

  const parsed = settingsSchema.safeParse({
    specialization: formData.get("specialization") ?? "",
    slotDurationMinutes: formData.get("slotDurationMinutes"),
    slotStepMinutes: formData.get("slotStepMinutes"),
    isPublic: formData.get("isPublic") === "on", // відмічений checkbox надсилає "on", невідмічений — нічого
    intervals,
  });
  if (!parsed.success) return error(parsed.error.issues[0].message);

  const { specialization, slotDurationMinutes, slotStepMinutes, isPublic } = parsed.data;

  // Замінюємо графік повністю одним batch: або все збережеться, або нічого
  await db.batch([
    db
      .update(trainerProfiles)
      .set({ specialization: specialization || null, slotDurationMinutes, slotStepMinutes, isPublic })
      .where(eq(trainerProfiles.id, trainer.id)),
    db.delete(workingHours).where(eq(workingHours.trainerId, trainer.id)),
    db.insert(workingHours).values(parsed.data.intervals.map((i) => ({ trainerId: trainer.id, ...i }))),
  ]);

  revalidateTrainer(slug);
  revalidatePath("/find");
  return { status: "success", message: "Налаштування збережено" };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const timeOffSchema = z
  .object({
    startDate: z.string().regex(DATE, "Вкажіть дату початку"),
    endDate: z.string().regex(DATE, "Вкажіть дату завершення"),
    note: z.string().trim().max(100, "Коментар задовгий"),
  })
  .refine((v) => v.startDate <= v.endDate, "Дата завершення не може бути раніше за дату початку");

export async function addTimeOff(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const slug = String(formData.get("slug") ?? "");
  const trainer = await findEditableTrainer(slug);
  if (!trainer) return error("Немає доступу до налаштувань цього тренера");

  const parsed = timeOffSchema.safeParse({
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate") || formData.get("startDate"), // один день — можна не вказувати кінець
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return error(parsed.error.issues[0].message);

  const { startDate, endDate, note } = parsed.data;
  if (endDate < todayInTimezone(trainer.timezone)) return error("Цей період уже минув");

  await db.insert(timeOff).values({ trainerId: trainer.id, startDate, endDate, note: note || null });

  // Записи, які вже є в цей період, не скасовуються автоматично — попереджаємо тренера
  const conflicts = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(
      and(
        eq(bookings.trainerId, trainer.id),
        eq(bookings.status, "booked"),
        gte(bookings.startsAt, zonedDateTime(startDate, "00:00", trainer.timezone)),
        lte(bookings.startsAt, zonedDateTime(addDays(endDate, 1), "00:00", trainer.timezone)),
      ),
    );

  revalidateTrainer(slug);
  return {
    status: "success",
    message: conflicts.length
      ? `Збережено. Увага: у цей період уже є записів: ${conflicts.length} — їх треба перенести або скасувати`
      : "Збережено: у ці дні запис закритий",
  };
}

export async function deleteTimeOff(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const slug = String(formData.get("slug") ?? "");
  const trainer = await findEditableTrainer(slug);
  if (!trainer) return error("Немає доступу до налаштувань цього тренера");

  // trainerId в умові: видалити можна лише СВІЙ вихідний
  await db
    .delete(timeOff)
    .where(and(eq(timeOff.id, String(formData.get("id") ?? "")), eq(timeOff.trainerId, trainer.id)));

  revalidateTrainer(slug);
  return { status: "success", message: "Видалено" };
}

// Індивідуальна тривалість тренувань для клієнта ("" — як за замовчуванням)
export async function setClientDuration(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const slug = String(formData.get("slug") ?? "");
  const trainer = await findEditableTrainer(slug);
  if (!trainer) return error("Немає доступу");

  const raw = String(formData.get("minutes") ?? "");
  const parsed = durationSchema.safeParse(raw);
  if (raw !== "" && !parsed.success) return error(parsed.error.issues[0].message);
  const minutes = raw === "" ? null : (parsed.data ?? null);

  const clientId = String(formData.get("clientId") ?? "");
  const updated = await db
    .update(trainerClients)
    .set({ sessionDurationMinutes: minutes })
    .where(and(eq(trainerClients.trainerId, trainer.id), eq(trainerClients.clientId, clientId)))
    .returning({ id: trainerClients.id });
  if (updated.length === 0) return error("Це не ваш клієнт");

  revalidatePath(`/dashboard/${slug}/clients/${clientId}`);
  return { status: "success", message: "Збережено. Діятиме для нових записів" };
}
