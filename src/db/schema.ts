import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/* ------------------------------------------------------------------ */
/* Користувачі                                                         */
/* ------------------------------------------------------------------ */

// Ролі в системі. Роль admin/super_admin ніколи не видається під час
// реєстрації — лише вручну (через seed або базу).
export const USER_ROLES = ["super_admin", "admin", "trainer", "client"] as const;
export type UserRole = (typeof USER_ROLES)[number];

// Таблиця "user" — спільна для всіх ролей. Її структура сумісна з
// бібліотекою Better Auth, яку ми підключимо на етапі авторизації.
export const users = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  phone: text("phone"),
  role: text("role").$type<UserRole>().notNull().default("client"),
  banned: boolean("banned").notNull().default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Тренери                                                             */
/* ------------------------------------------------------------------ */

// Профіль тренера: додаткова інформація для користувача з роллю trainer
export const trainerProfiles = pgTable("trainer_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  // Частина адреси публічної сторінки тренера: /t/olena
  slug: text("slug").notNull().unique(),
  specialization: text("specialization"),
  // Тривалість одного тренування в хвилинах
  slotDurationMinutes: integer("slot_duration_minutes").notNull().default(60),
  timezone: text("timezone").notNull().default("Europe/Kyiv"),
  createdAt: createdAt(),
});

// Робочі години тренера: у які дні тижня й з котрої до котрої він працює
export const workingHours = pgTable(
  "working_hours",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    trainerId: uuid("trainer_id")
      .notNull()
      .references(() => trainerProfiles.id, { onDelete: "cascade" }),
    // День тижня: 1 = понеділок ... 7 = неділя
    weekday: smallint("weekday").notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
  },
  (t) => [uniqueIndex("working_hours_trainer_weekday_idx").on(t.trainerId, t.weekday)],
);

/* ------------------------------------------------------------------ */
/* Зв'язок тренер ↔ клієнт                                             */
/* ------------------------------------------------------------------ */

// Один клієнт може ходити до кількох тренерів, а в тренера багато
// клієнтів. Це зв'язок "багато до багатьох", тому потрібна окрема таблиця.
export const trainerClients = pgTable(
  "trainer_clients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    trainerId: uuid("trainer_id")
      .notNull()
      .references(() => trainerProfiles.id, { onDelete: "cascade" }),
    clientId: text("client_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Нотатка тренера про клієнта (цілі, травми тощо)
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("trainer_clients_pair_idx").on(t.trainerId, t.clientId)],
);

/* ------------------------------------------------------------------ */
/* Пакети тренувань                                                    */
/* ------------------------------------------------------------------ */

// Разові тренування (оплата за кожне) — це записи без пакета (package_id = null)
// with_expiry — N тренувань, які треба використати до певної дати
// no_expiry   — N тренувань без обмеження в часі
export const packageKind = pgEnum("package_kind", ["with_expiry", "no_expiry"]);

export const packages = pgTable("packages", {
  id: uuid("id").primaryKey().defaultRandom(),
  trainerId: uuid("trainer_id")
    .notNull()
    .references(() => trainerProfiles.id, { onDelete: "cascade" }),
  clientId: text("client_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  kind: packageKind("kind").notNull(),
  totalSessions: integer("total_sessions").notNull(),
  validFrom: date("valid_from").notNull(),
  // Для with_expiry — остання дата, коли можна використати пакет
  validUntil: date("valid_until"),
  priceUah: integer("price_uah"),
  isPaid: boolean("is_paid").notNull().default(false),
  createdAt: createdAt(),
});

/* ------------------------------------------------------------------ */
/* Записи на тренування                                                */
/* ------------------------------------------------------------------ */

export const bookingStatus = pgEnum("booking_status", ["booked", "cancelled"]);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    trainerId: uuid("trainer_id")
      .notNull()
      .references(() => trainerProfiles.id, { onDelete: "cascade" }),
    clientId: text("client_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // З якого пакета списується тренування (може бути порожнім)
    packageId: uuid("package_id").references(() => packages.id, { onDelete: "set null" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    // Скасування не списується з пакета (ми лояльні 🙂)
    status: bookingStatus("status").notNull().default("booked"),
    createdAt: createdAt(),
  },
  (t) => [
    // Захист від подвійного запису: у тренера не може бути двох АКТИВНИХ
    // записів на той самий час. Скасовані записи не враховуються.
    uniqueIndex("bookings_trainer_slot_active_idx")
      .on(t.trainerId, t.startsAt)
      .where(sql`${t.status} = 'booked'`),
  ],
);

export type User = typeof users.$inferSelect;
export type TrainerProfile = typeof trainerProfiles.$inferSelect;
export type Package = typeof packages.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
