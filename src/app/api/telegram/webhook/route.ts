// Webhook: сюди Telegram надсилає кожне повідомлення, яке люди пишуть нашому боту.
// Адресу й секрет реєструє скрипт `npm run telegram:webhook`.
import { timingSafeEqual } from "node:crypto";
import { handleTelegramUpdate } from "@/lib/telegram-commands";
import type { TelegramUpdate } from "@/lib/telegram";

// Telegram додає до кожного запиту заголовок із секретом, який ми задали при реєстрації webhook.
// Без цієї перевірки будь-хто міг би надіслати на цю адресу підроблене "повідомлення".
function isFromTelegram(request: Request) {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const actual = request.headers.get("x-telegram-bot-api-secret-token");
  if (!expected || !actual || expected.length !== actual.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
}

export async function POST(request: Request) {
  if (!isFromTelegram(request)) return new Response("Forbidden", { status: 403 });

  const update = (await request.json().catch(() => null)) as TelegramUpdate | null;
  if (update) {
    try {
      await handleTelegramUpdate(update);
    } catch (error) {
      // Відповідаємо 200 навіть при помилці: інакше Telegram повторюватиме той самий update знову й знову
      console.error("[telegram] webhook", error);
    }
  }
  return Response.json({ ok: true });
}
