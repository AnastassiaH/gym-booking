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

  // Вхід через Google (OAuth 2.0 / OpenID Connect). Вмикається, лише якщо задані ключі.
  // Google віддає ім'я, email (уже підтверджений Google) і фото — фото потрапить у user.image.
  socialProviders:
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            prompt: "select_account", // завжди показувати вибір акаунта Google
          },
        }
      : {},

  // Якщо email із Google уже є в базі, Better Auth прив'яже Google до цього акаунта —
  // але ЛИШЕ коли email у нашій базі підтверджений. Інакше хтось міг би заздалегідь
  // зареєструватися з чужим email і отримати доступ, коли власник увійде через Google.
  account: {
    accountLinking: { enabled: true, trustedProviders: ["google"] },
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
