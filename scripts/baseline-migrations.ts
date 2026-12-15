// ОДНОРАЗОВО для бази, яку раніше створили через db:push (у нас — прод).
// Схема там уже така, як у перших міграціях, тож виконувати їх не можна (CREATE TABLE впаде).
// Скрипт лише ЗАПИСУЄ їх як застосовані — так само, як це зробив би сам мігратор Drizzle.
// Після цього npm run db:migrate застосовуватиме тільки нові міграції.
import { config } from "dotenv";
config({ path: ".env.local" });

// Міграції, що описують схему, яка вже є в базі. Нові сюди НЕ додавати.
const BASELINE = ["0000_baseline", "0001_booking_no_overlap"];

async function main() {
  const { db } = await import("../src/db");
  const { sql } = await import("drizzle-orm");
  const { readMigrationFiles } = await import("drizzle-orm/migrator");
  const { readFileSync } = await import("node:fs");
  const journal = JSON.parse(readFileSync("./drizzle/meta/_journal.json", "utf8")) as { entries: { tag: string }[] };

  // Захист: таблиці мають уже існувати — інакше це нова база, і їй потрібен звичайний db:migrate
  const exists = await db.execute(sql`SELECT to_regclass('public."user"') IS NOT NULL AS ok`);
  if (!exists.rows[0]?.ok) {
    console.error("⛔ Таблиць ще немає — це нова база. Запустіть npm run db:migrate замість baseline.");
    process.exit(1);
  }

  // Та сама службова таблиця, яку веде мігратор Drizzle
  await db.execute(sql`CREATE SCHEMA IF NOT EXISTS drizzle`);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint)
  `);
  const applied = await db.execute(sql`SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations`);
  if (Number(applied.rows[0]?.n) > 0) {
    console.log("ℹ️ Міграції вже записані — baseline не потрібен.");
    return;
  }

  // readMigrationFiles рахує hash і час так само, як мігратор, — записи збігатимуться
  const migrations = readMigrationFiles({ migrationsFolder: "./drizzle" });
  const tags = journal.entries.map((e) => e.tag);
  for (const [i, m] of migrations.entries()) {
    if (!BASELINE.includes(tags[i])) continue;
    await db.execute(sql`INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES (${m.hash}, ${m.folderMillis})`);
    console.log(`✔ ${tags[i]} позначено як застосовану`);
  }
  console.log("✅ Baseline готовий. Далі: npm run db:migrate застосовуватиме лише нові міграції.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
