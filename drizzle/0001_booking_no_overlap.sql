-- Обмеження, яке Drizzle не вміє описати в schema.ts (тому міграція написана вручну).
-- btree_gist дозволяє в одному GiST-індексі порівнювати і звичайні значення (trainer_id через =),
-- і діапазони часу (через && — "перетинаються").
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
-- Exclusion constraint: у тренера не може бути двох АКТИВНИХ записів, що перетинаються в часі.
-- tstzrange(starts_at, ends_at, '[)') — півінтервал: 09:00–10:00 і 10:00–11:00 НЕ перетинаються.
-- Порушення дає помилку з кодом 23P01 (exclusion_violation).
-- DO-блок робить міграцію безпечною для баз, де обмеження вже створив старий скрипт.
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
