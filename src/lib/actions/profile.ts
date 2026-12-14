"use server";

import { del, put } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { AVATAR_MAX_BYTES, detectImageType, IMAGE_MIME } from "@/lib/image-file";
import { isDemoEmail } from "@/lib/demo";
import { getSession } from "@/lib/session";

export type ProfileState = { status: "idle" | "success" | "error"; message: string };

const profileSchema = z.object({
  name: z.string().trim().min(2, "Ім'я має містити щонайменше 2 символи").max(60, "Ім'я задовге"),
  // Порожнє поле = телефону немає
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9\s()-]{10,20})?$/, "Перевірте номер телефону, наприклад +380 67 123 45 67")
    .transform((value) => value || null),
});

// Ім'я і телефон. Роль тут змінити неможливо: схема її просто не приймає.
export async function updateProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Увійдіть в акаунт" };
  if (isDemoEmail(session.user.email)) return { status: "error", message: "У демо-режимі це недоступно" };

  const parsed = profileSchema.safeParse({ name: formData.get("name") ?? "", phone: formData.get("phone") ?? "" });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  await db
    .update(users)
    .set({ name: parsed.data.name, phone: parsed.data.phone, updatedAt: new Date() })
    .where(eq(users.id, session.user.id));

  // Ім'я показується в шапці на всіх сторінках — оновлюємо весь layout
  revalidatePath("/", "layout");
  return { status: "success", message: "Зміни збережено" };
}

// Наші файли лежать у Vercel Blob; чужі адреси (наприклад, фото з Google) не видаляємо
function isOwnBlob(url: string | null | undefined): url is string {
  return Boolean(url && new URL(url).hostname.endsWith(".blob.vercel-storage.com"));
}

export async function uploadAvatar(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Увійдіть в акаунт" };
  if (isDemoEmail(session.user.email)) return { status: "error", message: "У демо-режимі це недоступно" };

  // Доступ до сховища: статичний токен або OIDC (BLOB_STORE_ID + короткоживучий токен від Vercel)
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    return { status: "error", message: "Сховище для фото ще не налаштоване" };
  }

  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) return { status: "error", message: "Оберіть фото" };
  if (file.size > AVATAR_MAX_BYTES) return { status: "error", message: "Файл завеликий" };

  // Перевіряємо вміст файлу, а не лише його назву чи тип, які надіслав браузер
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return { status: "error", message: "Підтримуються лише фото JPEG, PNG або WebP" };

  // Випадковий суфікс: нова адреса для кожного фото, тож браузер не покаже старе з кешу
  const blob = await put(`avatars/${session.user.id}.${type === "jpeg" ? "jpg" : type}`, Buffer.from(bytes), {
    access: "public",
    addRandomSuffix: true,
    contentType: IMAGE_MIME[type],
  });

  const oldImage = session.user.image;
  await db.update(users).set({ image: blob.url, updatedAt: new Date() }).where(eq(users.id, session.user.id));

  // Старе фото більше не потрібне — видаляємо, щоб не займало місце в сховищі
  if (isOwnBlob(oldImage)) await del(oldImage).catch(() => undefined);

  revalidatePath("/", "layout");
  return { status: "success", message: "Фото оновлено" };
}

export async function removeAvatar(): Promise<ProfileState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Увійдіть в акаунт" };
  if (isDemoEmail(session.user.email)) return { status: "error", message: "У демо-режимі це недоступно" };

  const oldImage = session.user.image;
  await db.update(users).set({ image: null, updatedAt: new Date() }).where(eq(users.id, session.user.id));
  if (isOwnBlob(oldImage)) await del(oldImage).catch(() => undefined);

  revalidatePath("/", "layout");
  return { status: "success", message: "Фото видалено" };
}
