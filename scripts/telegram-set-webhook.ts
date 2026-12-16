// Реєструє адресу webhook у Telegram: куди бот пересилатиме повідомлення від людей.
// Запускати один раз (і після зміни домену): npm run telegram:webhook -- https://gym-booking-eight.vercel.app
// Потрібні TELEGRAM_BOT_TOKEN і TELEGRAM_WEBHOOK_SECRET у .env.local — ті самі, що у Vercel.
import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const site = process.argv[2]?.replace(/\/$/, "");
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!site?.startsWith("https://") || !token || !secret) {
    console.error("Використання: npm run telegram:webhook -- https://<домен>  (потрібні TELEGRAM_BOT_TOKEN і TELEGRAM_WEBHOOK_SECRET)");
    process.exit(1);
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: `${site}/api/telegram/webhook`, secret_token: secret, allowed_updates: ["message"] }),
  });
  console.log(res.ok ? `✅ Webhook: ${site}/api/telegram/webhook` : "❌ Помилка", await res.json());
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
