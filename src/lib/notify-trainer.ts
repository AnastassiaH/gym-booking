// Листи тренеру про дії клієнтів (запис, перенесення, скасування).
// Окремий модуль без "use server": це допоміжна функція, а не Server Action.
import { eq } from "drizzle-orm";
import { after } from "next/server";
import { db } from "@/db";
import { trainerProfiles, users, type TrainerProfile } from "@/db/schema";
import { buttonEmail, escapeHtml, sendEmail } from "./email";
import { getSiteUrl } from "./site-url";
import { sendTelegramMessage } from "./telegram";
import { dateKeyInTimezone, formatDateTime } from "./time";

export async function notifyTrainer(trainer: TrainerProfile, subject: string, intro: string, weekOf: Date) {
  const [owner] = await db
    .select({ name: users.name, email: users.email, telegramChatId: users.telegramChatId })
    .from(trainerProfiles)
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    .where(eq(trainerProfiles.id, trainer.id));
  if (!owner) return;

  // Посилання одразу на тиждень із цим тренуванням. headers() — лише до after()
  const url = `${await getSiteUrl()}/dashboard/${trainer.slug}?week=${dateKeyInTimezone(weekOf, trainer.timezone)}`;
  after(async () => {
    await sendEmail({
      to: owner.email,
      subject,
      ...buttonEmail({ name: owner.name, intro, button: "Відкрити розклад", url, outro: "Gym Booking" }),
    });
    // intro уже з екранованими даними й тегами <b> — Telegram розуміє такий HTML
    if (owner.telegramChatId) await sendTelegramMessage(owner.telegramChatId, `${intro}

<a href="${url}">Відкрити розклад</a>`);
  });
}

// Готові тексти, щоб формулювання були однакові
export const trainerEmails = {
  booked: (client: string, when: string) => ({
    subject: `Новий запис: ${client}`,
    intro: `<b>${escapeHtml(client)}</b> записався(лась) на тренування <b>${escapeHtml(when)}</b>.`,
  }),
  cancelled: (client: string, when: string) => ({
    subject: `Скасовано: ${client}`,
    intro: `<b>${escapeHtml(client)}</b> скасував(ла) тренування <b>${escapeHtml(when)}</b>. Цей час знову вільний.`,
  }),
  moved: (client: string, from: string, to: string) => ({
    subject: `Перенесено: ${client}`,
    intro: `<b>${escapeHtml(client)}</b> переніс(ла) тренування з <b>${escapeHtml(from)}</b> на <b>${escapeHtml(to)}</b>.`,
  }),
};

export const when = (date: Date, trainer: TrainerProfile) => formatDateTime(date, trainer.timezone);
