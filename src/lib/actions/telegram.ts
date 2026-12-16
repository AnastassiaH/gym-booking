"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { isDemoEmail } from "@/lib/demo";
import { requireSession } from "@/lib/session";
import { isTelegramConfigured, newTelegramLinkCode, TELEGRAM_LINK_TTL_MINUTES, telegramStartUrl } from "@/lib/telegram";

// «Підключити Telegram»: створюємо одноразовий код і відкриваємо бота за посиланням з цим кодом.
// Коли людина натисне Start, бот отримає код (див. telegram-commands.ts) і прив'яже chat_id до акаунта.
export async function connectTelegram() {
  const { user } = await requireSession();
  if (isDemoEmail(user.email) || !isTelegramConfigured()) redirect("/profile");

  const code = newTelegramLinkCode();
  await db
    .update(users)
    .set({ telegramLinkCode: code, telegramLinkExpiresAt: new Date(Date.now() + TELEGRAM_LINK_TTL_MINUTES * 60_000) })
    .where(eq(users.id, user.id));

  redirect(telegramStartUrl(code));
}

export async function disconnectTelegram() {
  const { user } = await requireSession();
  await db
    .update(users)
    .set({ telegramChatId: null, telegramLinkCode: null, telegramLinkExpiresAt: null, updatedAt: new Date() })
    .where(eq(users.id, user.id));
  revalidatePath("/profile");
}
