import { and, asc, desc, eq, getTableColumns, gte, sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { bookings, packages, trainerClients, trainerProfiles, users } from "@/db/schema";
import { getTrainerFreeSlots } from "./availability";
import { currentMonthRange, todayInTimezone } from "./time";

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

// Тренери, до яких ходить клієнт (з таблиці trainer_clients)
export async function getClientTrainers(clientId: string) {
  return db
    .select({
      slug: trainerProfiles.slug,
      name: users.name,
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

// Усе, що бачить тренер у своєму кабінеті: клієнти, їхня статистика та пакети
export async function getTrainerDashboard(slug: string) {
  await connection();

  // 1. Сам тренер (JOIN, щоб одразу отримати ім'я з таблиці user)
  const [trainer] = await db
    .select({ ...getTableColumns(trainerProfiles), name: users.name })
    .from(trainerProfiles)
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    .where(eq(trainerProfiles.slug, slug));

  if (!trainer) return null;

  const now = new Date().toISOString();
  const { start } = currentMonthRange(trainer.timezone);
  const today = todayInTimezone(trainer.timezone);

  const [clients, stats, packageRows] = await Promise.all([
    // 2. Клієнти тренера
    db
      .select({
        id: users.id,
        name: users.name,
        phone: users.phone,
        email: users.email,
        note: trainerClients.note,
      })
      .from(trainerClients)
      .innerJoin(users, eq(users.id, trainerClients.clientId))
      .where(eq(trainerClients.trainerId, trainer.id))
      .orderBy(asc(users.name)),

    // 3. Статистика записів по кожному клієнту — один SQL-запит з GROUP BY:
    //    скільки відвідано цього місяця, скільки заплановано, коли наступне
    db
      .select({
        clientId: bookings.clientId,
        attendedThisMonth: sql<number>`count(*) filter (
          where ${bookings.startsAt} >= ${start.toISOString()}::timestamptz
            and ${bookings.startsAt} < ${now}::timestamptz
        )`.mapWith(Number),
        attendedTotal: sql<number>`count(*) filter (
          where ${bookings.startsAt} < ${now}::timestamptz
        )`.mapWith(Number),
        upcoming: sql<number>`count(*) filter (
          where ${bookings.startsAt} >= ${now}::timestamptz
        )`.mapWith(Number),
        nextSession: sql<string | null>`min(${bookings.startsAt}) filter (
          where ${bookings.startsAt} >= ${now}::timestamptz
        )`,
      })
      .from(bookings)
      .where(and(eq(bookings.trainerId, trainer.id), eq(bookings.status, "booked")))
      .groupBy(bookings.clientId),

    // 4. Пакети з кількістю використаних тренувань (LEFT JOIN + GROUP BY).
    //    Скасовані тренування не рахуються — вони не списуються з пакета.
    db
      .select({
        ...getTableColumns(packages),
        used: sql<number>`count(${bookings.id}) filter (
          where ${bookings.status} = 'booked'
        )`.mapWith(Number),
      })
      .from(packages)
      .leftJoin(bookings, eq(bookings.packageId, packages.id))
      .where(eq(packages.trainerId, trainer.id))
      .groupBy(packages.id),
  ]);

  // 5. Збираємо все разом для кожного клієнта
  const clientsWithStats = clients.map((client) => {
    const clientStats = stats.find((s) => s.clientId === client.id);

    // Активний пакет: ще не прострочений і в ньому залишилися тренування
    const activePackage = packageRows
      .filter((p) => p.clientId === client.id)
      .filter((p) => p.validUntil === null || p.validUntil >= today)
      .map((p) => ({ ...p, remaining: p.totalSessions - p.used }))
      .filter((p) => p.remaining > 0)
      .sort((a, b) => b.validFrom.localeCompare(a.validFrom))[0];

    return {
      ...client,
      attendedThisMonth: clientStats?.attendedThisMonth ?? 0,
      attendedTotal: clientStats?.attendedTotal ?? 0,
      upcoming: clientStats?.upcoming ?? 0,
      nextSession: clientStats?.nextSession ? new Date(clientStats.nextSession) : null,
      activePackage: activePackage ?? null,
    };
  });

  return { trainer, clients: clientsWithStats };
}

export type DashboardClient = NonNullable<
  Awaited<ReturnType<typeof getTrainerDashboard>>
>["clients"][number];

// Публічна сторінка тренера: профіль і вільні слоти на найближчі дні
export async function getTrainerPublicPage(slug: string) {
  await connection();

  const [trainer] = await db
    .select({ ...getTableColumns(trainerProfiles), name: users.name })
    .from(trainerProfiles)
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    .where(eq(trainerProfiles.slug, slug));

  if (!trainer) return null;

  const days = await getTrainerFreeSlots(trainer);
  return { trainer, days };
}

// Кабінет клієнта. Кожна вкладка читає лише свої дані.
const clientBookingFields = {
  id: bookings.id,
  startsAt: bookings.startsAt,
  endsAt: bookings.endsAt,
  status: bookings.status,
  packageId: bookings.packageId,
  trainerName: users.name,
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
  return rows
    .map((p) => ({ ...p, remaining: p.totalSessions - p.used }))
    .filter((p) => p.remaining > 0 && (p.validUntil === null || p.validUntil >= today));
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
  const days = (await getTrainerFreeSlots(row.trainer, { excludeBookingId: bookingId })).map((day) => ({
    ...day,
    slots: day.slots.filter((slot) => slot.startsAt !== currentIso),
  }));

  return { ...row, days };
}
