// Демо-кабінет тренера для рекрутерів і всіх охочих: вхід одним кліком, без реєстрації.
// Усі демо-користувачі мають email у домені demo.invalid (RFC 2606: такого домену не існує),
// тож листи їм не надсилаються, а скинути демо = видалити всіх користувачів цього домену
// (тренерський профіль, клієнти, записи й пакети видаляються каскадно).
import { createHmac } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { and, eq, gt, like } from "drizzle-orm";
import { db } from "@/db";
import { accounts, bookings, packages, timeOff, trainerClients, trainerProfiles, users, workingHours } from "@/db/schema";
import { addDays, todayInTimezone, zonedDateTime } from "./time";
import { weekStartOf } from "./week";

export const DEMO_DOMAIN = "demo.invalid";
export const DEMO_SLUG = "demo";
const DEMO_TRAINER_EMAIL = `trainer@${DEMO_DOMAIN}`;
const RESET_AFTER_MINUTES = 30;
const TZ = "Europe/Kyiv";

export const isDemoEmail = (email: string) => email.toLowerCase().endsWith(`@${DEMO_DOMAIN}`);

// Пароль демо-тренера ніде не зберігається й не показується: його виводимо з секрету сервера
function demoPassword() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is not set");
  return createHmac("sha256", secret).update("gym-booking-demo-trainer").digest("base64url");
}

const CLIENTS = [
  { name: "Олена Мороз", phone: "+380501234567" },
  { name: "Марко Савчук", phone: "+380671112233" },
  { name: "Софія Литвин", phone: null },
  { name: "Андрій Ткач", phone: "+380935556677" },
  { name: "Тарас Гнатюк", phone: "+380992223344" },
];

// Типовий тиждень: [день тижня 0=пн, час, індекс клієнта]
const WEEK_TEMPLATE: [number, string, number][] = [
  [0, "09:00", 0], [0, "11:00", 1], [0, "15:00", 2], [0, "17:00", 3],
  [1, "10:00", 3], [1, "14:00", 4], [1, "18:00", 0],
  [2, "09:00", 1], [2, "12:00", 2], [2, "16:00", 0],
  [3, "10:00", 4], [3, "15:00", 1], [3, "17:30", 3],
  [4, "09:00", 0], [4, "11:00", 2], [4, "14:30", 4],
  [5, "10:00", 1],
];
const LONG_SESSIONS_CLIENT = 4; // у цього клієнта тренування по 90 хвилин

// Видаляє старі демо-дані й створює свіжі відносно поточного тижня.
async function resetDemo() {
  const id = () => crypto.randomUUID();
  const now = new Date();
  const today = todayInTimezone(TZ);
  const monday = weekStartOf(today);

  const trainerUserId = id();
  const trainerId = id();
  const clients = CLIENTS.map((c, i) => ({
    id: id(),
    name: c.name,
    phone: c.phone,
    email: `client-${i + 1}@${DEMO_DOMAIN}`,
    emailVerified: true,
  }));

  const packageIds = [id(), id(), id()];
  const pkgList = [
    // Оплачений, з терміном дії
    { id: packageIds[0], client: 0, totalSessions: 12, priceUah: 5400, paymentStatus: "paid" as const, paidAt: now, kind: "with_expiry" as const, validFrom: addDays(monday, -21), validUntil: addDays(monday, 40) },
    // Клієнт повідомив про оплату — тренер побачить банер
    { id: packageIds[1], client: 1, totalSessions: 10, priceUah: 4500, paymentStatus: "pending" as const, paymentReportedAt: now, kind: "no_expiry" as const, validFrom: addDays(monday, -14), validUntil: null },
    // Ще не оплачений
    { id: packageIds[2], client: 2, totalSessions: 4, priceUah: 2000, paymentStatus: "unpaid" as const, kind: "with_expiry" as const, validFrom: monday, validUntil: addDays(monday, 30) },
  ];
  const packageByClient = new Map(pkgList.map((p) => [p.client, p]));
  const usedInPackage = new Map<string, number>();

  // Вихідний наступної п'ятниці — видно в календарі
  const dayOff = addDays(monday, 11);

  // Записи за 4 минулі тижні (історія, статистика), поточний і наступний
  const bookingRows = [];
  for (let week = -4; week <= 1; week++) {
    for (const [weekday, time, clientIdx] of WEEK_TEMPLATE) {
      const date = addDays(monday, week * 7 + weekday);
      if (date === dayOff) continue;
      const startsAt = zonedDateTime(date, time, TZ);
      const minutes = clientIdx === LONG_SESSIONS_CLIENT ? 90 : 60;
      const pkg = packageByClient.get(clientIdx);
      let packageId: string | null = null;
      if (pkg && date >= pkg.validFrom && (usedInPackage.get(pkg.id) ?? 0) < pkg.totalSessions) {
        packageId = pkg.id;
        usedInPackage.set(pkg.id, (usedInPackage.get(pkg.id) ?? 0) + 1);
      }
      bookingRows.push({
        trainerId,
        clientId: clients[clientIdx].id,
        packageId,
        startsAt,
        endsAt: new Date(startsAt.getTime() + minutes * 60_000),
        // Кілька скасованих у минулому — щоб історія виглядала живою
        status: week < 0 && (weekday + clientIdx + week) % 7 === 0 ? ("cancelled" as const) : ("booked" as const),
      });
    }
  }

  const password = await hashPassword(demoPassword());
  const workdays = [1, 2, 3, 4, 5].flatMap((weekday) => [
    { trainerId, weekday, startTime: "09:00", endTime: "13:00" },
    { trainerId, weekday, startTime: "14:00", endTime: "19:00" },
  ]);

  // batch у neon-http виконується однією транзакцією: або все, або нічого
  await db.batch([
    db.delete(users).where(like(users.email, `%@${DEMO_DOMAIN}`)),
    db.insert(users).values([
      { id: trainerUserId, name: "Ірина Демченко", email: DEMO_TRAINER_EMAIL, emailVerified: true, role: "trainer" },
      ...clients,
    ]),
    db.insert(accounts).values({
      id: id(),
      userId: trainerUserId,
      accountId: trainerUserId,
      providerId: "credential",
      password,
    }),
    db.insert(trainerProfiles).values({
      id: trainerId,
      userId: trainerUserId,
      slug: DEMO_SLUG,
      specialization: "Силові та функціональні тренування",
      slotDurationMinutes: 60,
      slotStepMinutes: 30,
      isPublic: false, // демо не потрапляє в каталог
      timezone: TZ,
    }),
    db.insert(workingHours).values([...workdays, { trainerId, weekday: 6, startTime: "10:00", endTime: "14:00" }]),
    db.insert(timeOff).values({ trainerId, startDate: dayOff, endDate: dayOff, note: "Змагання" }),
    db.insert(trainerClients).values(
      clients.map((c, i) => ({
        trainerId,
        clientId: c.id,
        note: i === 0 ? "Готується до півмарафону, без стрибків — коліно." : null,
        sessionDurationMinutes: i === LONG_SESSIONS_CLIENT ? 90 : null,
        selfBooking: i !== 2,
      })),
    ),
    db.insert(packages).values(
      pkgList.map(({ client, ...p }) => ({ ...p, trainerId, clientId: clients[client].id })),
    ),
    db.insert(bookings).values(bookingRows),
  ]);
}

// Свіжий демо-кабінет: скидаємо не частіше ніж раз на 30 хвилин,
// щоб відвідувачі, які зайшли майже одночасно, не "викидали" один одного.
// force — перестворити одразу (наприклад, якщо пароль не підійшов, бо демо створив сервер з іншим секретом)
export async function prepareDemo({ force = false } = {}) {
  if (force) {
    await resetDemo();
    return { email: DEMO_TRAINER_EMAIL, password: demoPassword() };
  }
  const freshSince = new Date(Date.now() - RESET_AFTER_MINUTES * 60_000);
  const [fresh] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, DEMO_TRAINER_EMAIL), gt(users.createdAt, freshSince)));
  if (!fresh) await resetDemo();
  return { email: DEMO_TRAINER_EMAIL, password: demoPassword() };
}
