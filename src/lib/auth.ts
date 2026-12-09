import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import { accounts, sessions, users, verifications } from "@/db/schema";

// Головна конфігурація авторизації. Працює ЛИШЕ на сервері.
export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    // Better Auth шукає моделі за назвами user/session/account/verification,
    // а в нашій схемі експорти називаються в множині — зіставляємо їх
    schema: { user: users, session: sessions, account: accounts, verification: verifications },
  }),

  // Вхід за email і паролем. Пароль хешується (scrypt) — у базі лише хеш.
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },

  user: {
    additionalFields: {
      // input: false — роль НЕ можна передати під час реєстрації.
      // Усі нові користувачі стають клієнтами; тренера чи адміна
      // призначає лише сервер.
      role: { type: "string", input: false, defaultValue: "client" },
      phone: { type: "string", required: false },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // сесія живе 7 днів
    updateAge: 60 * 60 * 24, // і продовжується раз на добу, якщо користувач активний
  },

  // nextCookies має бути ОСТАННІМ плагіном: дозволяє Server Actions
  // встановлювати cookie сесії
  plugins: [nextCookies()],
});
