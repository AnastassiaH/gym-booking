// Дані для кабінету тренера (лише сервер).
// Кожна сторінка кабінету спершу викликає requireTrainerAccess — перевірка прав на сервері.
import { and, asc, desc, eq, getTableColumns, gte, lt, sql } from "drizzle-orm";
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
import { getClientDuration, getTrainerFreeSlots } from "./availability";
import { isAdmin, requireSession } from "./session";
import { isOfflineEmail } from "./offline-clients";
import { lastMonths, percent } from "./stats";
import { buildWeek, minutesInTimezone } from "./week";
import { addDays, currentMonthRange, dateKeyInTimezone, todayInTimezone, zonedDateTime } from "./time";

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
export async function getTrainerPackages(trainerId: string, clientId?: string) {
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
        selfBooking: trainerClients.selfBooking,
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
      isOffline: isOfflineEmail(client.email), // клієнт без акаунта, якого додав тренер
      // Клієнт натиснув «Я оплатив(ла)» — тренеру треба підтвердити
      paymentPending: packageRows.some((p) => p.clientId === client.id && p.paymentStatus === "pending"),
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
// Сторінка клієнта (layout + вкладки): доступ тренера і сам клієнт.
// cache(): layout і вкладка в одному запиті не роблять перевірку двічі.
export const requireTrainerClient = cache(async (slug: string, clientId: string) => {
  const access = await requireTrainerAccess(slug);
  const [client] = await getTrainerClients(access.trainer, clientId);
  // Не клієнт цього тренера → для нього такої сторінки "не існує"
  if (!client) notFound();
  return { ...access, client };
});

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

// Перенесення тренером: запис (лише свій, майбутній, активний) і вільні слоти під його тривалість
export async function getTrainerBookingForReschedule(trainer: TrainerProfile, bookingId: string) {
  await connection();
  const [row] = await db
    .select({ booking: bookings, clientName: users.name })
    .from(bookings)
    .innerJoin(users, eq(users.id, bookings.clientId))
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.trainerId, trainer.id),
        eq(bookings.status, "booked"),
        gte(bookings.startsAt, new Date()),
      ),
    );
  if (!row) return null;

  const currentIso = row.booking.startsAt.toISOString();
  const durationMinutes = Math.round((row.booking.endsAt.getTime() - row.booking.startsAt.getTime()) / 60_000);
  const days = (await getTrainerFreeSlots(trainer, { excludeBookingId: bookingId, durationMinutes })).map((day) => ({
    ...day,
    slots: day.slots.filter((slot) => slot.startsAt !== currentIso),
  }));

  return { ...row, days };
}

// Статистика тренера: KPI, тренування по місяцях, завантаженість днів тижня.
// Групуємо в часовому поясі тренера (AT TIME ZONE), інакше тренування о 00:30 за Києвом
// потрапило б у попередній день чи місяць (в UTC це ще 22:30).
export async function getTrainerStats(trainer: TrainerProfile) {
  await connection();
  const tz = trainer.timezone;
  const now = new Date();
  const months = lastMonths(todayInTimezone(tz), 6);
  const day = 24 * 60 * 60 * 1000;
  const since90 = new Date(now.getTime() - 90 * day);
  const since30 = new Date(now.getTime() - 30 * day);
  const nowIso = now.toISOString();

  const localMonth = sql<string>`to_char(${bookings.startsAt} at time zone ${tz}, 'YYYY-MM')`;
  const localWeekday = sql<number>`extract(isodow from ${bookings.startsAt} at time zone ${tz})`.mapWith(Number);

  const [monthly, weekdays, [summary]] = await Promise.all([
    db
      .select({
        month: localMonth,
        attended: sql<number>`count(*) filter (where ${bookings.status} = 'booked' and ${bookings.startsAt} < ${nowIso}::timestamptz)`.mapWith(Number),
        cancelled: sql<number>`count(*) filter (where ${bookings.status} = 'cancelled')`.mapWith(Number),
      })
      .from(bookings)
      .where(and(eq(bookings.trainerId, trainer.id), sql`${localMonth} >= ${months[0]}`))
      // GROUP BY 1 = за першою колонкою. Вираз з параметром ($1 у SELECT і $3 у GROUP BY)
      // PostgreSQL вважав би різними виразами і видав би помилку
      .groupBy(sql`1`),

    // Дні тижня — лише відбуті тренування за останні 90 днів
    db
      .select({ weekday: localWeekday, count: sql<number>`count(*)`.mapWith(Number) })
      .from(bookings)
      .where(
        and(
          eq(bookings.trainerId, trainer.id),
          eq(bookings.status, "booked"),
          gte(bookings.startsAt, since90),
          sql`${bookings.startsAt} < ${nowIso}::timestamptz`,
        ),
      )
      .groupBy(sql`1`),

    db
      .select({
        upcoming: sql<number>`count(*) filter (where ${bookings.status} = 'booked' and ${bookings.startsAt} >= ${nowIso}::timestamptz)`.mapWith(Number),
        activeClients: sql<number>`count(distinct ${bookings.clientId}) filter (where ${bookings.status} = 'booked' and ${bookings.startsAt} >= ${since30.toISOString()}::timestamptz)`.mapWith(Number),
        attended90: sql<number>`count(*) filter (where ${bookings.status} = 'booked' and ${bookings.startsAt} >= ${since90.toISOString()}::timestamptz and ${bookings.startsAt} < ${nowIso}::timestamptz)`.mapWith(Number),
        cancelled90: sql<number>`count(*) filter (where ${bookings.status} = 'cancelled' and ${bookings.startsAt} >= ${since90.toISOString()}::timestamptz)`.mapWith(Number),
      })
      .from(bookings)
      .where(eq(bookings.trainerId, trainer.id)),
  ]);

  // Місяці без жодного тренування теж показуємо — нулем
  const byMonth = months.map((month) => {
    const row = monthly.find((m) => m.month === month);
    return { month, attended: row?.attended ?? 0, cancelled: row?.cancelled ?? 0 };
  });

  return {
    byMonth,
    byWeekday: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
      weekday,
      count: weekdays.find((w) => w.weekday === weekday)?.count ?? 0,
    })),
    thisMonth: byMonth[5].attended,
    lastMonth: byMonth[4].attended,
    upcoming: summary.upcoming,
    activeClients: summary.activeClients,
    cancelRate: percent(summary.cancelled90, summary.attended90 + summary.cancelled90),
  };
}

// Запис клієнта тренером: вільні слоти під тривалість саме цього клієнта
export async function getTrainerBookingForm(trainer: TrainerProfile, clientId: string) {
  await connection();
  const [client] = await db
    .select({ name: users.name })
    .from(trainerClients)
    .innerJoin(users, eq(users.id, trainerClients.clientId))
    .where(and(eq(trainerClients.trainerId, trainer.id), eq(trainerClients.clientId, clientId)));
  if (!client) return null;

  const durationMinutes = await getClientDuration(trainer, clientId);
  const days = await getTrainerFreeSlots(trainer, { durationMinutes });
  return { clientName: client.name, durationMinutes, days };
}

// Запити «Я оплатив(ла)», які чекають на підтвердження тренера
export async function getPendingPayments(trainerId: string) {
  await connection();
  return db
    .select({
      packageId: packages.id,
      clientId: users.id,
      clientName: users.name,
      totalSessions: packages.totalSessions,
      priceUah: packages.priceUah,
    })
    .from(packages)
    .innerJoin(users, eq(users.id, packages.clientId))
    .where(and(eq(packages.trainerId, trainerId), eq(packages.paymentStatus, "pending")))
    .orderBy(asc(packages.paymentReportedAt));
}

// Тиждень тренера для календаря: записи, робочі години, перерви, вихідні й вільний час
export async function getTrainerWeek(trainer: TrainerProfile, weekStart: string) {
  await connection();
  const weekEnd = addDays(weekStart, 7);
  const rangeStart = zonedDateTime(weekStart, "00:00", trainer.timezone);
  const rangeEnd = zonedDateTime(weekEnd, "00:00", trainer.timezone);

  const [hours, periods, rows] = await Promise.all([
    db.select().from(workingHours).where(eq(workingHours.trainerId, trainer.id)),
    db
      .select({ startDate: timeOff.startDate, endDate: timeOff.endDate, note: timeOff.note })
      .from(timeOff)
      .where(and(eq(timeOff.trainerId, trainer.id), gte(timeOff.endDate, weekStart), lt(timeOff.startDate, weekEnd))),
    db
      .select({
        id: bookings.id,
        startsAt: bookings.startsAt,
        endsAt: bookings.endsAt,
        clientId: users.id,
        clientName: users.name,
      })
      .from(bookings)
      .innerJoin(users, eq(users.id, bookings.clientId))
      .where(
        and(
          eq(bookings.trainerId, trainer.id),
          eq(bookings.status, "booked"),
          gte(bookings.startsAt, rangeStart),
          lt(bookings.startsAt, rangeEnd),
        ),
      ),
  ]);

  const now = new Date();
  return buildWeek({
    weekStart,
    today: todayInTimezone(trainer.timezone),
    nowMinutes: minutesInTimezone(now, trainer.timezone),
    minFreeMinutes: trainer.slotDurationMinutes,
    workingHours: hours,
    timeOff: periods,
    bookings: rows,
    timeZone: trainer.timezone,
  });
}
