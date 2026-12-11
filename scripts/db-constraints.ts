// Обмеження, які Drizzle не вміє описати в schema.ts. Запускається після db:push
// (npm run db:push робить це автоматично). Скрипт можна запускати повторно — він ідемпотентний.
import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { db } = await import("../src/db");
  const { sql } = await import("drizzle-orm");

  // btree_gist дозволяє в одному GiST-індексі порівнювати і звичайні значення (trainer_id через =),
  // і діапазони часу (через && — "перетинаються")
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS btree_gist`);

  // Exclusion constraint: у тренера не може бути двох АКТИВНИХ записів, що перетинаються в часі.
  // tstzrange(starts_at, ends_at, '[)') — півінтервал: 09:00–10:00 і 10:00–11:00 НЕ перетинаються.
  // Порушення дає помилку з кодом 23P01 (exclusion_violation).
  await db.execute(sql`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'bookings_no_overlap') THEN
        ALTER TABLE bookings
          ADD CONSTRAINT bookings_no_overlap
          EXCLUDE USING gist (
            trainer_id WITH =,
            tstzrange(starts_at, ends_at, '[)') WITH &&
          )
          WHERE (status = 'booked');
      END IF;
    END $$;
  `);

  console.log("✅ Обмеження бази на місці: bookings_no_overlap");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
