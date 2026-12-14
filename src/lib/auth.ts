import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { after } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts, sessions, users, verifications } from "@/db/schema";
import { isDemoEmail } from "./demo";
import { buttonEmail, sendEmail } from "./email";

// Що не можна робити в демо-акаунті
const DEMO_LOCKED_PATHS = [
  "/change-password",
  "/set-password",
  "/change-email",
  "/update-user",
  "/delete-user",
  "/link-social",
  "/unlink-account",
  "/revoke-sessions",
];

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
    // Відновлення пароля: лист з одноразовим посиланням, що діє 1 годину
    resetPasswordTokenExpiresIn: 60 * 60,
    // Після зміни пароля виходимо з усіх пристроїв — раптом пароль хтось знав
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      // after(): лист надсилається ПІСЛЯ відповіді. Інакше за часом відповіді можна було б
      // здогадатися, чи існує акаунт з такою поштою (timing attack), і відповідь не чекає на Gmail
      after(() =>
        sendEmail({
          to: user.email,
          subject: "Відновлення пароля — Gym Booking",
          ...buttonEmail({
            name: user.name,
            intro: "Ви попросили змінити пароль. Натисніть кнопку, щоб задати новий.",
            button: "Задати новий пароль",
            url,
            outro: "Посилання діє 1 годину. Якщо ви не просили змінити пароль — просто ігноруйте цей лист.",
          }),
        }),
      );
    },
  },

  // Підтвердження email: лист одразу після реєстрації з паролем
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24, // посилання діє добу
    sendVerificationEmail: async ({ user, url }) => {
      after(() =>
        sendEmail({
          to: user.email,
          subject: "Підтвердіть email — Gym Booking",
          ...buttonEmail({
            name: user.name,
            intro: "Дякуємо за реєстрацію! Підтвердіть, будь ласка, що це ваша пошта.",
            button: "Підтвердити email",
            url,
            outro: "Посилання діє 24 години. Якщо ви не реєструвалися в Gym Booking — ігноруйте цей лист.",
          }),
        }),
      );
    },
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
      // Права адміна (null / "admin" / "super_admin"). input: false — видає лише сервер
      adminRole: { type: "string", input: false, required: false },
      phone: { type: "string", required: false },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // сесія живе 7 днів
    updateAge: 60 * 60 * 24, // і продовжується раз на добу, якщо користувач активний
  },

  // Заблоковані користувачі не можуть увійти жодним способом (пароль, Google):
  // перевіряємо перед створенням будь-якої сесії
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const [user] = await db.select({ banned: users.banned }).from(users).where(eq(users.id, session.userId));
          if (user?.banned) throw new APIError("FORBIDDEN", { message: "Акаунт заблоковано. Зверніться до адміністратора." });
        },
      },
    },
  },

  // Демо-акаунт спільний для всіх відвідувачів: блокуємо все, що змінює доступ до нього
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (!DEMO_LOCKED_PATHS.some((path) => ctx.path.startsWith(path))) return;
      const session = await getSessionFromCtx(ctx);
      if (session && isDemoEmail(session.user.email)) {
        throw new APIError("FORBIDDEN", { message: "У демо-режимі це недоступно" });
      }
    }),
  },

  // nextCookies має бути ОСТАННІМ плагіном: дозволяє Server Actions
  // встановлювати cookie сесії
  plugins: [nextCookies()],
});
