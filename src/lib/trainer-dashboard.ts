// Дані для кабінету тренера (лише сервер).
// Кожна сторінка кабінету спершу викликає requireTrainerAccess — перевірка прав на сервері.
import { and, asc, desc, eq, getTableColumns, gte, sql } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/db";
import {
  bookings,
  packages,
  timeOff,
  trainerClients,
  trainerProfiles,
  users,
  workingHours,
  type TrainerProfile,
} from "@/db/schema";
import { isAdmin, requireSession } from "./session";
import { currentMonthRange, dateKeyInTimezone, todayInTimezone } from "./time";

// cache() з React: у межах одного запиту layout і сторінка не ходять у базу двічі
const getTrainerBySlug = cache(async (slug: string) => {
  await connection();
  const [trainer] = await db
    .select({ ...getTableColumns(trainerProfiles), name: users.name })
    .from(trainerProfiles)
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    .where(eq(trainerProfiles.slug, slug));
  return trainer ?? null;
});

// Кабінет бачать лише сам тренер і адміни. Інших — на головну.
export async function requireTrainerAccess(slug: string) {
  const session = await requireSession(); // не увійшов → на /login
  const trainer = await getTrainerBySlug(slug);
  if (!trainer) notFound();

  const isOwner = trainer.userId === session.user.id;
  if (!isOwner && !isAdmin(session.user.role)) redirect("/");

  return { session, trainer, isOwner };
}

// Поля запису разом з клієнтом — для розкладу та історії
function selectTrainerBookings() {
  return db
    .select({
      id: bookings.id,
      startsAt: bookings.startsAt,
      status: bookings.status,
      packageId: bookings.packageId,
      clientId: users.id,
      clientName: users.name,
      clientImage: users.image,
      clientPhone: users.phone,
    })
    .from(bookings)
    .innerJoin(users, eq(users.id, bookings.clientId))
    .$dynamic();
}

export type TrainerBooking = Awaited<ReturnType<typeof getTrainerSchedule>>[number];

// Розклад: усі майбутні активні тренування
export async function getTrainerSchedule(trainerId: string, clientId?: string) {
  await connection();
  return selectTrainerBookings()
    .where(
      and(
        eq(bookings.trainerId, trainerId),
        eq(bookings.status, "booked"),
        gte(bookings.startsAt, new Date()),
        clientId ? eq(bookings.clientId, clientId) : undefined,
      ),
    )
    .orderBy(asc(bookings.startsAt))
    .limit(200);
}

// Історія: минулі та скасовані тренування (останні 50)
export async function getTrainerHistory(trainerId: string, clientId?: string) {
  await connection();
  const now = new Date().toISOString();
  return selectTrainerBookings()
    .where(
      and(
        eq(bookings.trainerId, trainerId),
        sql`(${bookings.startsAt} < ${now}::timestamptz or ${bookings.status} = 'cancelled')`,
        clientId ? eq(bookings.clientId, clientId) : undefined,
      ),
    )
    .orderBy(desc(bookings.startsAt))
    .limit(50);
}

// Пакети з кількістю використаних тренувань (скасовані не рахуються)
async function getTrainerPackages(trainerId: string, clientId?: string) {
  const rows = await db
    .select({
      ...getTableColumns(packages),
      used: sql<number>`count(${bookings.id}) filter (where ${bookings.status} = 'booked')`.mapWith(Number),
    })
    .from(packages)
    .leftJoin(bookings, eq(bookings.packageId, packages.id))
    .where(and(eq(packages.trainerId, trainerId), clientId ? eq(packages.clientId, clientId) : undefined))
    .groupBy(packages.id)
    .orderBy(desc(packages.validFrom));
  return rows.map((p) => ({ ...p, remaining: p.totalSessions - p.used }));
}

export type TrainerPackage = Awaited<ReturnType<typeof getTrainerPackages>>[number];

// Пакет активний, якщо не прострочений і в ньому ще є тренування
export function isPackageActive(pkg: TrainerPackage, today: string) {
  return pkg.remaining > 0 && (pkg.validUntil === null || pkg.validUntil >= today);
}

// Клієнти тренера зі статистикою (або один клієнт, якщо передано clientId)
export async function getTrainerClients(trainer: TrainerProfile, clientId?: string) {
  await connection();
  const now = new Date().toISOString();
  const { start } = currentMonthRange(trainer.timezone);
  const today = todayInTimezone(trainer.timezone);

  const [clients, stats, packageRows] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        image: users.image,
        phone: users.phone,
        email: users.email,
        note: trainerClients.note,
        sessionDurationMinutes: trainerClients.sessionDurationMinutes,
      })
      .from(trainerClients)
      .innerJoin(users, eq(users.id, trainerClients.clientId))
      .where(and(eq(trainerClients.trainerId, trainer.id), clientId ? eq(trainerClients.clientId, clientId) : undefined))
      .orderBy(asc(users.name)),

    // Статистика по кожному клієнту одним запитом: GROUP BY + COUNT(*) FILTER
    db
      .select({
        clientId: bookings.clientId,
        attendedThisMonth: sql<number>`count(*) filter (
          where ${bookings.startsAt} >= ${start.toISOString()}::timestamptz
            and ${bookings.startsAt} < ${now}::timestamptz
        )`.mapWith(Number),
        attendedTotal: sql<number>`count(*) filter (where ${bookings.startsAt} < ${now}::timestamptz)`.mapWith(Number),
        upcoming: sql<number>`count(*) filter (where ${bookings.startsAt} >= ${now}::timestamptz)`.mapWith(Number),
        nextSession: sql<string | null>`min(${bookings.startsAt}) filter (where ${bookings.startsAt} >= ${now}::timestamptz)`,
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.trainerId, trainer.id),
          eq(bookings.status, "booked"),
          clientId ? eq(bookings.clientId, clientId) : undefined,
        ),
      )
      .groupBy(bookings.clientId),

    getTrainerPackages(trainer.id, clientId),
  ]);

  return clients.map((client) => {
    const clientStats = stats.find((s) => s.clientId === client.id);
    const activePackage = packageRows.find((p) => p.clientId === client.id && isPackageActive(p, today)) ?? null;

    return {
      ...client,
      attendedThisMonth: clientStats?.attendedThisMonth ?? 0,
      attendedTotal: clientStats?.attendedTotal ?? 0,
      upcoming: clientStats?.upcoming ?? 0,
      nextSession: clientStats?.nextSession ? new Date(clientStats.nextSession) : null,
      activePackage,
    };
  });
}

export type DashboardClient = Awaited<ReturnType<typeof getTrainerClients>>[number];

// Сторінка одного клієнта: статистика, усі пакети, розклад і історія саме з цим тренером
export async function getTrainerClientDetails(trainer: TrainerProfile, clientId: string) {
  const [[client], packageRows, upcoming, history] = await Promise.all([
    getTrainerClients(trainer, clientId),
    getTrainerPackages(trainer.id, clientId),
    getTrainerSchedule(trainer.id, clientId),
    getTrainerHistory(trainer.id, clientId),
  ]);

  // Не клієнт цього тренера → для нього такої сторінки "не існує"
  if (!client) return null;
  return { client, packages: packageRows, upcoming, history };
}

// Сторінка «Налаштування»: тижневий графік і майбутні вихідні/відпустки
// (з кількістю записів, які вже потрапили в ці дні)
export async function getTrainerSettings(trainer: TrainerProfile) {
  await connection();
  const today = todayInTimezone(trainer.timezone);

  const [hours, periods, upcoming] = await Promise.all([
    db.select().from(workingHours).where(eq(workingHours.trainerId, trainer.id)),
    db
      .select()
      .from(timeOff)
      .where(and(eq(timeOff.trainerId, trainer.id), gte(timeOff.endDate, today)))
      .orderBy(asc(timeOff.startDate)),
    db
      .select({ startsAt: bookings.startsAt })
      .from(bookings)
      .where(and(eq(bookings.trainerId, trainer.id), eq(bookings.status, "booked"), gte(bookings.startsAt, new Date()))),
  ]);

  const bookingDays = upcoming.map((b) => dateKeyInTimezone(b.startsAt, trainer.timezone));

  return {
    // "09:00:00" з PostgreSQL → "09:00" для полів <input type="time">
    intervals: hours.map((h) => ({
      weekday: h.weekday,
      startTime: h.startTime.slice(0, 5),
      endTime: h.endTime.slice(0, 5),
    })),
    timeOff: periods.map((p) => ({
      ...p,
      bookingsCount: bookingDays.filter((d) => p.startDate <= d && d <= p.endDate).length,
    })),
  };
}
