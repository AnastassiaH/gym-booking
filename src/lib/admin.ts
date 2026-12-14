// Дані для адмін-панелі (лише сервер). Кожна сторінка панелі спершу викликає requireAdmin.
import { and, asc, count, desc, eq, gte, ilike, isNotNull, not, or, sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { bookings, trainerClients, trainerProfiles, users, type UserRole } from "@/db/schema";
import { currentMonthRange } from "./time";

export { requireAdmin } from "./session";

// Технічні акаунти (офлайн-клієнти, демо) у статистиці й списках не потрібні
const realUsers = not(ilike(users.email, "%.invalid"));

export async function getAdminOverview() {
  await connection();
  const { start } = currentMonthRange();

  const [[totals], byRole, [monthBookings]] = await Promise.all([
    db
      .select({ users: count(), newThisMonth: sql<number>`count(*) filter (where ${users.createdAt} >= ${start.toISOString()}::timestamptz)`.mapWith(Number) })
      .from(users)
      .where(realUsers),
    db.select({ role: users.role, total: count() }).from(users).where(realUsers).groupBy(users.role),
    db
      .select({ total: count() })
      .from(bookings)
      .innerJoin(users, eq(users.id, bookings.clientId))
      .where(and(eq(bookings.status, "booked"), gte(bookings.startsAt, start), realUsers)),
  ]);

  const roleCount = (role: string) => byRole.find((r) => r.role === role)?.total ?? 0;
  return {
    users: totals.users,
    newThisMonth: totals.newThisMonth,
    trainers: roleCount("trainer"),
    clients: roleCount("client"),
    bookingsThisMonth: monthBookings.total,
  };
}

// Тренери з кількістю клієнтів і майбутніх тренувань
export async function getAdminTrainers() {
  await connection();
  const now = new Date().toISOString();
  return db
    .select({
      slug: trainerProfiles.slug,
      name: users.name,
      email: users.email,
      image: users.image,
      specialization: trainerProfiles.specialization,
      isPublic: trainerProfiles.isPublic,
      banned: users.banned,
      clients: sql<number>`(select count(*) from ${trainerClients} where ${trainerClients.trainerId} = ${trainerProfiles.id})`.mapWith(Number),
      upcoming: sql<number>`(select count(*) from ${bookings} where ${bookings.trainerId} = ${trainerProfiles.id} and ${bookings.status} = 'booked' and ${bookings.startsAt} >= ${now}::timestamptz)`.mapWith(Number),
    })
    .from(trainerProfiles)
    .innerJoin(users, eq(users.id, trainerProfiles.userId))
    .where(realUsers)
    .orderBy(asc(users.name));
}

export const USERS_PAGE_SIZE = 30;

// Користувачі з пошуком за іменем/email, фільтром за роллю й пагінацією
// "admins" — усі, хто має права адміна
export type UsersFilter = UserRole | "admins";

export async function getAdminUsers({ query = "", role, page = 1 }: { query?: string; role?: UsersFilter; page?: number }) {
  await connection();
  // % і _ у LIKE — спецсимволи; екрануємо, як у каталозі тренерів
  const q = query.trim().slice(0, 60).replace(/[\\%_]/g, (c) => `\\${c}`);
  const where = and(
    realUsers,
    role === "admins"
      ? isNotNull(users.adminRole)
      : role
        ? eq(users.role, role)
        : undefined,
    q ? or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`)) : undefined,
  );

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        image: users.image,
        role: users.role,
        adminRole: users.adminRole,
        banned: users.banned,
        banReason: users.banReason,
        createdAt: users.createdAt,
        // Slug кабінету — лише в тренерів, що заповнили анкету (інакше null)
        trainerSlug: trainerProfiles.slug,
      })
      .from(users)
      .leftJoin(trainerProfiles, eq(trainerProfiles.userId, users.id))
      .where(where)
      .orderBy(desc(users.createdAt))
      .limit(USERS_PAGE_SIZE)
      .offset((page - 1) * USERS_PAGE_SIZE),
    db.select({ total: count() }).from(users).where(where),
  ]);

  return { rows, total, pages: Math.max(1, Math.ceil(total / USERS_PAGE_SIZE)) };
}

export type AdminUser = Awaited<ReturnType<typeof getAdminUsers>>["rows"][number];

// Картка користувача для адміна (лише перегляд)
export async function getAdminUser(userId: string) {
  await connection();
  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      image: users.image,
      role: users.role,
      adminRole: users.adminRole,
      banned: users.banned,
      banReason: users.banReason,
      createdAt: users.createdAt,
      trainerSlug: trainerProfiles.slug,
    })
    .from(users)
    .leftJoin(trainerProfiles, eq(trainerProfiles.userId, users.id))
    .where(eq(users.id, userId));
  return user ?? null;
}
