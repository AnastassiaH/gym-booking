"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { trainerProfiles, users, workingHours } from "@/db/schema";
import { requireSession } from "@/lib/session";

// Стан форми, який повертає Server Action (для useActionState)
export type OnboardingState = { error: string | null };

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/; // "09:00"

// Схема валідації даних анкети (Zod). Перевіряємо на СЕРВЕРІ,
// бо дані з форми можна підробити в обхід інтерфейсу.
const onboardingSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,30}$/, "Адреса: 3–30 символів, лише латинські літери, цифри та дефіс"),
  specialization: z.string().trim().max(100, "Спеціалізація задовга").optional(),
  slotDurationMinutes: z.coerce
    .number()
    .refine((n) => [30, 45, 60, 90, 120].includes(n), "Оберіть тривалість зі списку"),
  hours: z
    .array(
      z.object({
        weekday: z.number().int().min(1).max(7),
        startTime: z.string().regex(TIME),
        endTime: z.string().regex(TIME),
      }),
    )
    .min(1, "Оберіть хоча б один робочий день")
    .refine((list) => list.every((h) => h.startTime < h.endTime), "Початок має бути раніше за кінець"),
});

export async function createTrainerProfile(
  _prevState: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  // 1. Хто робить запит? Без сесії — на сторінку входу
  const session = await requireSession();
  const userId = session.user.id;

  // 2. У користувача ще не має бути профілю тренера
  const [existing] = await db
    .select({ slug: trainerProfiles.slug })
    .from(trainerProfiles)
    .where(eq(trainerProfiles.userId, userId));
  if (existing) redirect(`/dashboard/${existing.slug}`);

  // 3. Збираємо й валідуємо дані форми
  const parsed = onboardingSchema.safeParse({
    slug: formData.get("slug"),
    specialization: formData.get("specialization") || undefined,
    slotDurationMinutes: formData.get("slotDurationMinutes"),
    hours: WEEKDAYS.filter((d) => formData.get(`day-${d}`) === "on").map((d) => ({
      weekday: d,
      startTime: formData.get(`start-${d}`),
      endTime: formData.get(`end-${d}`),
    })),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Перевірте дані форми" };
  }

  const { slug, specialization, slotDurationMinutes, hours } = parsed.data;

  // 4. Адреса сторінки має бути унікальною
  const [taken] = await db
    .select({ id: trainerProfiles.id })
    .from(trainerProfiles)
    .where(eq(trainerProfiles.slug, slug));
  if (taken) return { error: "Ця адреса вже зайнята, оберіть іншу" };

  // 5. Записуємо все одним batch: або всі запити виконаються, або жоден
  const profileId = crypto.randomUUID();
  await db.batch([
    db.insert(trainerProfiles).values({ id: profileId, userId, slug, specialization, slotDurationMinutes }),
    db.insert(workingHours).values(hours.map((h) => ({ trainerId: profileId, ...h }))),
    // Роль тренера встановлює лише сервер — і лише тут
    db.update(users).set({ role: "trainer", updatedAt: new Date() }).where(eq(users.id, userId)),
  ]);

  redirect(`/dashboard/${slug}`);
}
