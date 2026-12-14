"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { packages, trainerClients, trainerProfiles, users, type PaymentStatus } from "@/db/schema";
import { buttonEmail, escapeHtml, sendEmail } from "@/lib/email";
import { canTransition, PAYMENT_TRANSITIONS, type PaymentAction } from "@/lib/payment";
import { getSession } from "@/lib/session";
import { getSiteUrl } from "@/lib/site-url";
import { todayInTimezone } from "@/lib/time";
import { findEditableTrainer } from "@/lib/trainer-access";

export type PackageState = { status: "idle" | "success" | "error"; message: string };

const error = (message: string): PackageState => ({ status: "error", message });

function revalidatePackages(slug: string) {
  revalidatePath(`/dashboard/${slug}`, "layout");
  revalidatePath("/my", "layout");
}

async function email(to: { name: string; email: string }, subject: string, intro: string, path: string, button: string) {
  const url = `${await getSiteUrl()}${path}`; // headers() — лише до after()
  after(() =>
    sendEmail({ to: to.email, subject, ...buttonEmail({ name: to.name, intro, button, url, outro: "Gym Booking" }) }),
  );
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const packageSchema = z
  .object({
    totalSessions: z.coerce.number().int().min(1, "Щонайменше 1 тренування").max(100, "Не більше 100 тренувань"),
    priceUah: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : Number(v)))
      .refine((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= 1_000_000), "Перевірте ціну"),
    kind: z.enum(["with_expiry", "no_expiry"]),
    validFrom: z.string().regex(DATE, "Вкажіть дату початку"),
    validUntil: z.string().transform((v) => v || null),
    alreadyPaid: z.boolean(),
  })
  .refine((p) => p.kind === "no_expiry" || (p.validUntil !== null && DATE.test(p.validUntil)), {
    message: "Вкажіть, до якої дати діє пакет",
  })
  .refine((p) => p.kind === "no_expiry" || p.validUntil! >= p.validFrom, {
    message: "Дата завершення не може бути раніше за дату початку",
  });

// Тренер створює пакет для свого клієнта
export async function createPackage(_prev: PackageState, formData: FormData): Promise<PackageState> {
  const slug = String(formData.get("slug") ?? "");
  const trainer = await findEditableTrainer(slug);
  if (!trainer) return error("Немає доступу");

  const clientId = String(formData.get("clientId") ?? "");
  const [link] = await db
    .select({ id: trainerClients.id })
    .from(trainerClients)
    .where(and(eq(trainerClients.trainerId, trainer.id), eq(trainerClients.clientId, clientId)));
  if (!link) return error("Це не ваш клієнт");

  const parsed = packageSchema.safeParse({
    totalSessions: formData.get("totalSessions"),
    priceUah: formData.get("priceUah") ?? "",
    kind: formData.get("kind"),
    validFrom: formData.get("validFrom") || todayInTimezone(trainer.timezone),
    validUntil: formData.get("validUntil") ?? "",
    alreadyPaid: formData.get("alreadyPaid") === "on",
  });
  if (!parsed.success) return error(parsed.error.issues[0].message);

  const { alreadyPaid, kind, validUntil, ...data } = parsed.data;
  await db.insert(packages).values({
    trainerId: trainer.id,
    clientId,
    kind,
    validUntil: kind === "with_expiry" ? validUntil : null,
    ...data,
    paymentStatus: alreadyPaid ? "paid" : "unpaid",
    paidAt: alreadyPaid ? new Date() : null,
  });

  revalidatePackages(slug);
  return { status: "success", message: "Пакет додано" };
}

// Перехід статусу оплати "compare-and-set": UPDATE ... WHERE status = <очікуваний>.
// Якщо хтось уже змінив статус (тренер у двох вкладках, клієнт натиснув одночасно) —
// оновиться 0 рядків, і ми не перезапишемо чужу зміну.
async function transition(packageId: string, from: PaymentStatus, action: PaymentAction) {
  const to = PAYMENT_TRANSITIONS[action].to;
  const now = new Date();
  const updated = await db
    .update(packages)
    .set({
      paymentStatus: to,
      paidAt: to === "paid" ? now : null,
      paymentReportedAt: action === "report" ? now : to === "paid" ? undefined : null,
    })
    .where(and(eq(packages.id, packageId), eq(packages.paymentStatus, from)))
    .returning({ id: packages.id });
  return updated.length > 0;
}

// Тренер: підтвердити / відхилити / скасувати оплату
export async function changePaymentStatus(_prev: PackageState, formData: FormData): Promise<PackageState> {
  const slug = String(formData.get("slug") ?? "");
  const trainer = await findEditableTrainer(slug);
  if (!trainer) return error("Немає доступу");

  const action = String(formData.get("action")) as PaymentAction;
  if (!["confirm", "reject", "revoke"].includes(action)) return error("Невідома дія");

  const [row] = await db
    .select({ pkg: packages, clientName: users.name, clientEmail: users.email })
    .from(packages)
    .innerJoin(users, eq(users.id, packages.clientId))
    .where(and(eq(packages.id, String(formData.get("packageId") ?? "")), eq(packages.trainerId, trainer.id)));
  if (!row) return error("Пакет не знайдено");

  if (!canTransition(action, row.pkg.paymentStatus, "trainer")) return error("Цю дію зараз не можна виконати");
  if (!(await transition(row.pkg.id, row.pkg.paymentStatus, action))) {
    return error("Статус уже змінився — оновіть сторінку");
  }

  const client = { name: row.clientName, email: row.clientEmail };
  const what = `пакет на ${row.pkg.totalSessions} тренувань`;
  if (action === "confirm") {
    await email(client, "Оплату підтверджено — Gym Booking", `Тренер підтвердив оплату: ${escapeHtml(what)}. Дякуємо!`, "/my/packages", "Мої пакети");
  } else if (action === "reject") {
    await email(
      client,
      "Оплату не знайдено — Gym Booking",
      `Тренер поки не бачить оплати за ${escapeHtml(what)}. Перевірте переказ або напишіть тренеру.`,
      "/my/packages",
      "Мої пакети",
    );
  }

  revalidatePackages(slug);
  const messages = { confirm: "Оплату підтверджено", reject: "Запит відхилено", revoke: "Оплату скасовано" } as const;
  return { status: "success", message: messages[action as keyof typeof messages] };
}

// Клієнт: «Я оплатив(ла)» — тренер отримає лист і запит на підтвердження
export async function reportPayment(_prev: PackageState, formData: FormData): Promise<PackageState> {
  const session = await getSession();
  if (!session) return error("Увійдіть в акаунт");

  const [row] = await db
    .select({ pkg: packages, trainerSlug: trainerProfiles.slug, trainerName: users.name, trainerEmail: users.email })
    .from(packages)
    .innerJoin(trainerProfiles, eq(trainerProfiles.id, packages.trainerId))
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    // clientId в умові: повідомити можна лише про СВІЙ пакет
    .where(and(eq(packages.id, String(formData.get("packageId") ?? "")), eq(packages.clientId, session.user.id)));
  if (!row) return error("Пакет не знайдено");

  if (!canTransition("report", row.pkg.paymentStatus, "client")) return error("Про оплату вже повідомлено");
  if (!(await transition(row.pkg.id, row.pkg.paymentStatus, "report"))) return error("Статус уже змінився — оновіть сторінку");

  await email(
    { name: row.trainerName, email: row.trainerEmail },
    "Клієнт повідомив про оплату — Gym Booking",
    `${escapeHtml(session.user.name)} повідомляє, що оплатив(ла) пакет на ${row.pkg.totalSessions} тренувань. Перевірте надходження й підтвердіть оплату.`,
    `/dashboard/${row.trainerSlug}/clients/${session.user.id}/packages`,
    "Відкрити клієнта",
  );

  revalidatePackages(row.trainerSlug);
  return { status: "success", message: "Дякуємо! Тренер підтвердить оплату" };
}
