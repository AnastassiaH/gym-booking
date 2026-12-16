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
  index,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/* ------------------------------------------------------------------ */
/* Користувачі                                                         */
/* ------------------------------------------------------------------ */

// Роль у системі: клієнт або тренер. Права адміна — окремо, у admin_role.
export const USER_ROLES = ["trainer", "client"] as const;
export type UserRole = (typeof USER_ROLES)[number];

// Права адміна — окремо від ролі: клієнт чи тренер може бути ще й адміном.
// null — звичайний користувач. Видаються лише вручну: супер-адміном у панелі або через seed.
export const ADMIN_ROLES = ["admin", "super_admin"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

// Таблиця "user" — спільна для всіх ролей. Її структура сумісна з
// бібліотекою Better Auth: вона читає й записує цю таблицю сама.
export const users = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  phone: text("phone"),
  role: text("role").$type<UserRole>().notNull().default("client"),
  adminRole: text("admin_role").$type<AdminRole>(),
  banned: boolean("banned").notNull().default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires", { withTimezone: true }),
  // Telegram: chat_id з'являється, коли людина натиснула Start у нашому боті за посиланням з профілю.
  // Бот може писати лише тим, хто сам почав з ним чат, — тому ні нік, ні телефон не потрібні.
  telegramChatId: text("telegram_chat_id").unique(),
  // Одноразовий код для посилання t.me/<бот>?start=<код> і час, до якого він дійсний
  telegramLinkCode: text("telegram_link_code").unique(),
  telegramLinkExpiresAt: timestamp("telegram_link_expires_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Таблиці авторизації (Better Auth)                                   */
/* ------------------------------------------------------------------ */

// Активні сесії: після входу тут з'являється запис із токеном, а сам токен
// зберігається в браузері в cookie з HttpOnly
export const sessions = pgTable("session", {
  id: text("id").primaryKey(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Способи входу користувача: email + пароль (providerId = "credential",
// тут зберігається ХЕШ пароля) або Google (providerId = "google").
// В одного користувача може бути кілька способів входу.
export const accounts = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Одноразові токени: підтвердження пошти, відновлення пароля
export const verifications = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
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
  // Тривалість тренування за замовчуванням, хв (окремому клієнту можна задати іншу)
  slotDurationMinutes: integer("slot_duration_minutes").notNull().default(60),
  // Крок запису, хв: з яким інтервалом можна починати тренування (09:00, 09:30, 10:00…)
  slotStepMinutes: integer("slot_step_minutes").notNull().default(30),
  // Чи показувати тренера в каталозі «Знайти тренера». Тренер вирішує сам — за замовчуванням ні
  isPublic: boolean("is_public").notNull().default(false),
  timezone: text("timezone").notNull().default("Europe/Kyiv"),
  createdAt: createdAt(),
});

// Робочі години тренера: у які дні тижня й з котрої до котрої він працює.
// На один день може бути кілька проміжків — так задається перерва (09:00–13:00 і 15:00–19:00).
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
  (t) => [index("working_hours_trainer_weekday_idx").on(t.trainerId, t.weekday)],
);

// Вихідні й відпустки: дати, коли запис до тренера закритий (обидві дати включно)
export const timeOff = pgTable(
  "time_off",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    trainerId: uuid("trainer_id")
      .notNull()
      .references(() => trainerProfiles.id, { onDelete: "cascade" }),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [index("time_off_trainer_idx").on(t.trainerId, t.endDate)],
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
    // Індивідуальна тривалість тренувань цього клієнта, хв; null — як у тренера за замовчуванням
    sessionDurationMinutes: integer("session_duration_minutes"),
    // Чи може клієнт сам записуватися й переносити тренування на сайті (тренер може вимкнути)
    selfBooking: boolean("self_booking").notNull().default(true),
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

// Статус оплати пакета: не оплачено → клієнт повідомив про оплату (очікує підтвердження) → оплачено.
// Хто й які переходи може робити — src/lib/payment.ts
export const PAYMENT_STATUSES = ["unpaid", "pending", "paid"] as const;
export const paymentStatus = pgEnum("payment_status", PAYMENT_STATUSES);
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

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
  paymentStatus: paymentStatus("payment_status").notNull().default("unpaid"),
  // Коли клієнт натиснув «Я оплатив(ла)» і коли тренер підтвердив оплату
  paymentReportedAt: timestamp("payment_reported_at", { withTimezone: true }),
  paidAt: timestamp("paid_at", { withTimezone: true }),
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
    // Коли клієнту надіслали нагадування в Telegram (щоб не надіслати двічі)
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    // Захист від подвійного запису: у тренера не може бути двох АКТИВНИХ
    // записів на той самий час. Скасовані записи не враховуються.
    // Від ЧАСТКОВОГО перетину (09:00–10:30 і 09:30–10:30) захищає exclusion constraint
    // bookings_no_overlap — його додає scripts/db-constraints.ts (Drizzle не вміє їх описувати).
    uniqueIndex("bookings_trainer_slot_active_idx")
      .on(t.trainerId, t.startsAt)
      .where(sql`${t.status} = 'booked'`),
  ],
);

export type TrainerProfile = typeof trainerProfiles.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
