"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { trainerClients, users } from "@/db/schema";
import { offlineEmail } from "@/lib/offline-clients";
import { findEditableTrainer } from "@/lib/trainer-access";

export type ClientFormState = { status: "idle" | "success" | "error"; message: string };

const offlineClientSchema = z.object({
  name: z.string().trim().min(2, "Ім'я має містити щонайменше 2 символи").max(60, "Ім'я задовге"),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9\s()-]{10,20})?$/, "Перевірте номер телефону, наприклад +380 67 123 45 67")
    .transform((value) => value || null),
});

// Клієнт без акаунта: тренер веде його записи й статистику сам.
// Користувач без жодного способу входу (ні пароля, ні Google) — увійти під ним неможливо.
export async function addOfflineClient(_prev: ClientFormState, formData: FormData): Promise<ClientFormState> {
  const slug = String(formData.get("slug") ?? "");
  const trainer = await findEditableTrainer(slug);
  if (!trainer) return { status: "error", message: "Немає доступу" };

  const parsed = offlineClientSchema.safeParse({ name: formData.get("name") ?? "", phone: formData.get("phone") ?? "" });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const id = crypto.randomUUID();
  // Обидві вставки разом: або є і клієнт, і зв'язок з тренером, або нічого
  await db.batch([
    db.insert(users).values({ id, email: offlineEmail(id), role: "client", ...parsed.data }),
    // Самозапис вимкнено: на сайті цей клієнт не буває
    db.insert(trainerClients).values({ trainerId: trainer.id, clientId: id, selfBooking: false }),
  ]);

  revalidatePath(`/dashboard/${slug}`, "layout");
  redirect(`/dashboard/${slug}/clients/${id}`);
}

// Дозволити / заборонити клієнту записуватися самому
export async function setSelfBooking(_prev: ClientFormState, formData: FormData): Promise<ClientFormState> {
  const slug = String(formData.get("slug") ?? "");
  const trainer = await findEditableTrainer(slug);
  if (!trainer) return { status: "error", message: "Немає доступу" };

  const selfBooking = formData.get("selfBooking") === "on";
  const updated = await db
    .update(trainerClients)
    .set({ selfBooking })
    .where(and(eq(trainerClients.trainerId, trainer.id), eq(trainerClients.clientId, String(formData.get("clientId") ?? ""))))
    .returning({ id: trainerClients.id });
  if (updated.length === 0) return { status: "error", message: "Це не ваш клієнт" };

  revalidatePath(`/dashboard/${slug}`, "layout");
  return {
    status: "success",
    message: selfBooking ? "Клієнт може записуватися сам" : "Тепер записуєте лише ви",
  };
}
