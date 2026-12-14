import { and, asc, desc, eq, getTableColumns, gte, ilike, or, sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { accounts, bookings, packages, trainerClients, trainerProfiles, users } from "@/db/schema";
import { getClientDuration, getTrainerFreeSlots } from "./availability";
import { canSelfBook } from "./self-booking";
import { todayInTimezone } from "./time";

// Список тренерів для головної сторінки
export async function getTrainers() {
  // Дані мають бути свіжими на кожен запит, тому не дозволяємо Next.js
  // виконати запит під час збірки (prerender)
  await connection();

  return db
    .select({
      slug: trainerProfiles.slug,
      name: users.name,
      specialization: trainerProfiles.specialization,
    })
    .from(trainerProfiles)
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    .orderBy(asc(users.name));
}

// Каталог «Знайти тренера»: лише тренери, які самі дозволили себе показувати.
// query шукає за іменем або спеціалізацією без урахування регістру (ILIKE).
export async function getPublicTrainers(query = "") {
  await connection();

  // % і _ у LIKE — спецсимволи; екрануємо, щоб "100%" шукало саме "100%"
  const q = query.trim().slice(0, 50).replace(/[\\%_]/g, (c) => `\\${c}`);

  return db
    .select({
      slug: trainerProfiles.slug,
      name: users.name,
      image: users.image,
      specialization: trainerProfiles.specialization,
      slotDurationMinutes: trainerProfiles.slotDurationMinutes,
    })
    .from(trainerProfiles)
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    .where(
      and(
        eq(trainerProfiles.isPublic, true),
        q ? or(ilike(users.name, `%${q}%`), ilike(trainerProfiles.specialization, `%${q}%`)) : undefined,
      ),
    )
    .orderBy(asc(users.name))
    .limit(50);
}

// Тренери, до яких ходить клієнт (з таблиці trainer_clients)
export async function getClientTrainers(clientId: string) {
  return db
    .select({
      slug: trainerProfiles.slug,
      name: users.name,
      image: users.image,
      specialization: trainerProfiles.specialization,
    })
    .from(trainerClients)
    .innerJoin(trainerProfiles, eq(trainerProfiles.id, trainerClients.trainerId))
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    .where(eq(trainerClients.clientId, clientId))
    .orderBy(asc(users.name));
}

// Адреса кабінету тренера за id користувача (null, якщо це не тренер)
export async function getTrainerSlugByUserId(userId: string) {
  const [row] = await db
    .select({ slug: trainerProfiles.slug })
    .from(trainerProfiles)
    .where(eq(trainerProfiles.userId, userId));
  return row?.slug ?? null;
}

// Публічна сторінка тренера: профіль і вільні слоти на найближчі дні
// clientId — якщо сторінку відкрив клієнт: слоти рахуються під його тривалість тренувань
export async function getTrainerPublicPage(slug: string, clientId?: string) {
  await connection();

  const [trainer] = await db
    .select({ ...getTableColumns(trainerProfiles), name: users.name, image: users.image })
    .from(trainerProfiles)
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    .where(eq(trainerProfiles.slug, slug));

  if (!trainer) return null;

  const [durationMinutes, selfBookingAllowed] = clientId
    ? await Promise.all([getClientDuration(trainer, clientId), canSelfBook(trainer.id, clientId)])
    : [trainer.slotDurationMinutes, true];
  const days = await getTrainerFreeSlots(trainer, { durationMinutes });
  return { trainer, days, durationMinutes, selfBookingAllowed };
}

// Кабінет клієнта. Кожна вкладка читає лише свої дані.
const clientBookingFields = {
  id: bookings.id,
  startsAt: bookings.startsAt,
  endsAt: bookings.endsAt,
  status: bookings.status,
  packageId: bookings.packageId,
  trainerName: users.name,
  trainerImage: users.image,
  trainerSlug: trainerProfiles.slug,
  timezone: trainerProfiles.timezone,
};

function selectClientBookings() {
  return db
    .select(clientBookingFields)
    .from(bookings)
    .innerJoin(trainerProfiles, eq(trainerProfiles.id, bookings.trainerId))
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    .$dynamic();
}

// Найближчі активні тренування
export async function getClientUpcoming(clientId: string) {
  await connection();
  return selectClientBookings()
    .where(and(eq(bookings.clientId, clientId), eq(bookings.status, "booked"), gte(bookings.startsAt, new Date())))
    .orderBy(asc(bookings.startsAt));
}

// Історія: усе, що вже минуло, плюс скасовані записи
export async function getClientHistory(clientId: string) {
  await connection();
  const now = new Date().toISOString();
  return selectClientBookings()
    .where(
      and(
        eq(bookings.clientId, clientId),
        sql`(${bookings.startsAt} < ${now}::timestamptz or ${bookings.status} = 'cancelled')`,
      ),
    )
    .orderBy(desc(bookings.startsAt))
    .limit(30);
}

// Активні пакети з залишком (скасовані записи не рахуються)
export async function getClientPackages(clientId: string) {
  await connection();
  const rows = await db
    .select({
      ...getTableColumns(packages),
      trainerName: users.name,
      used: sql<number>`count(${bookings.id}) filter (where ${bookings.status} = 'booked')`.mapWith(Number),
    })
    .from(packages)
    .innerJoin(trainerProfiles, eq(trainerProfiles.id, packages.trainerId))
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    .leftJoin(bookings, eq(bookings.packageId, packages.id))
    .where(eq(packages.clientId, clientId))
    .groupBy(packages.id, users.name);

  const today = todayInTimezone();
  // Активні пакети, а також ще не оплачені (навіть якщо тренування вже використано — оплатити треба)
  return rows
    .map((p) => ({ ...p, remaining: p.totalSessions - p.used }))
    .filter(
      (p) => (p.remaining > 0 && (p.validUntil === null || p.validUntil >= today)) || p.paymentStatus !== "paid",
    );
}

export type ClientBooking = Awaited<ReturnType<typeof getClientUpcoming>>[number];

// Запис клієнта для перенесення: лише власний, активний і ще не минулий
export async function getBookingForReschedule(bookingId: string, clientId: string) {
  await connection();

  const [row] = await db
    .select({ booking: bookings, trainer: trainerProfiles, trainerName: users.name })
    .from(bookings)
    .innerJoin(trainerProfiles, eq(trainerProfiles.id, bookings.trainerId))
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.clientId, clientId),
        eq(bookings.status, "booked"),
        gte(bookings.startsAt, new Date()),
      ),
    );

  if (!row) return null;

  // Поточний час клієнта не пропонуємо як "новий"
  const currentIso = row.booking.startsAt.toISOString();
  // Тривалість лишається тією ж, що й у поточного запису
  const durationMinutes = Math.round((row.booking.endsAt.getTime() - row.booking.startsAt.getTime()) / 60_000);
  const days = (await getTrainerFreeSlots(row.trainer, { excludeBookingId: bookingId, durationMinutes })).map((day) => ({
    ...day,
    slots: day.slots.filter((slot) => slot.startsAt !== currentIso),
  }));

  return { ...row, days };
}

// Чи є в користувача пароль (акаунт "credential"), чи він входить лише через Google
export async function hasPasswordAccount(userId: string) {
  const [row] = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.providerId, "credential")))
    .limit(1);
  return Boolean(row);
}
