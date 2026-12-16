// Обробка команд, які люди пишуть боту. Викликається з webhook-маршруту.
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { escapeHtml } from "./email";
import { sendTelegramMessage, type TelegramUpdate } from "./telegram";

const HELP =
  "Це бот <b>Gym Booking</b>: нагадування про тренування й сповіщення про записи.\n\n" +
  "Щоб підключити його, відкрийте <b>Профіль</b> на сайті й натисніть «Підключити Telegram».\n" +
  "Вимкнути сповіщення: /stop";

export async function handleTelegramUpdate(update: TelegramUpdate) {
  const message = update.message;
  // Лише особисті чати з ботом, не групи
  if (!message?.text || message.chat.type !== "private") return;
  const chatId = String(message.chat.id);
  const [command, arg] = message.text.trim().split(/\s+/, 2);

  if (command === "/start" && arg) {
    // Код з посилання в профілі: знаходимо, чий він, і чи не прострочений
    const [user] = await db
      .select({ id: users.id, name: users.name })
      .from(users)
      .where(and(eq(users.telegramLinkCode, arg), gt(users.telegramLinkExpiresAt, new Date())));
    if (!user) {
      await sendTelegramMessage(chatId, "Посилання недійсне або застаріло. Відкрийте профіль на сайті й натисніть «Підключити Telegram» ще раз.");
      return;
    }
    // Цей Telegram міг бути прив'язаний до іншого акаунта — відв'язуємо там (chat_id унікальний)
    await db.batch([
      db.update(users).set({ telegramChatId: null }).where(eq(users.telegramChatId, chatId)),
      db
        .update(users)
        .set({ telegramChatId: chatId, telegramLinkCode: null, telegramLinkExpiresAt: null, updatedAt: new Date() })
        .where(eq(users.id, user.id)),
    ]);
    await sendTelegramMessage(
      chatId,
      `✅ Готово, ${escapeHtml(user.name)}! Сюди приходитимуть нагадування про тренування й сповіщення про записи.\n\nВимкнути: /stop`,
    );
    return;
  }

  if (command === "/stop") {
    const unlinked = await db
      .update(users)
      .set({ telegramChatId: null, updatedAt: new Date() })
      .where(eq(users.telegramChatId, chatId))
      .returning({ id: users.id });
    await sendTelegramMessage(
      chatId,
      unlinked.length ? "Сповіщення вимкнено. Підключити знову можна в профілі на сайті." : "Сповіщення й так не підключені.",
    );
    return;
  }

  await sendTelegramMessage(chatId, HELP);
}
