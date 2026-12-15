// Застосовує нові міграції з папки drizzle/ до бази з DATABASE_URL.
// Запускається автоматично під час деплою на Vercel (скрипт vercel-build у package.json),
// тож кожен деплой спершу оновлює схему бази, а потім збирає застосунок.
// Вже застосовані міграції пропускаються (їхній список — у таблиці drizzle.__drizzle_migrations).
import { config } from "dotenv";
config({ path: ".env.local" }); // локально; на Vercel змінні вже в оточенні

async function main() {
  const { db } = await import("../src/db");
  const { migrate } = await import("drizzle-orm/neon-http/migrator");

  console.log(`⏳ Міграції бази (${process.env.VERCEL_ENV ?? "local"})…`);
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("✅ Схема бази актуальна");
}

main().catch((error) => {
  console.error("❌ Міграція не вдалася — деплой зупинено, стара версія сайту продовжує працювати.");
  console.error(error);
  process.exit(1);
});
