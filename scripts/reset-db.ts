// Повністю очищає базу: видаляє всі таблиці та типи.
// Потрібно, коли схема змінилася кардинально. Запуск: npm run db:reset
// ⚠️ Видаляє ВСІ дані! Лише для розробки.
import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { assertDevDatabase } = await import("./lib/guard");
  assertDevDatabase("db:reset");

  const { db } = await import("../src/db");
  const { sql } = await import("drizzle-orm");

  await db.execute(sql`
    DO $$
    DECLARE r record;
    BEGIN
      FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
        EXECUTE 'DROP TABLE IF EXISTS public.' || quote_ident(r.tablename) || ' CASCADE';
      END LOOP;
      FOR r IN SELECT t.typname FROM pg_type t
               JOIN pg_namespace n ON n.oid = t.typnamespace
               WHERE n.nspname = 'public' AND t.typtype = 'e' LOOP
        EXECUTE 'DROP TYPE IF EXISTS public.' || quote_ident(r.typname) || ' CASCADE';
      END LOOP;
    END $$;
  `);

  console.log("🧹 Базу очищено. Тепер запустіть: npm run db:migrate && npm run db:seed");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
