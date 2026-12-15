// Заповнює базу тестовими даними. Запуск: npm run db:seed
// Скрипт спочатку все очищає, тому його можна запускати скільки завгодно разів.
import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { assertDevDatabase } = await import("./lib/guard");
  assertDevDatabase("db:seed");

  const { db } = await import("../src/db");
  const s = await import("../src/db/schema");
  const { hashPassword } = await import("better-auth/crypto");
  const { addDays, todayInTimezone, zonedDateTime } = await import(
    "../src/lib/time"
  );

  // Очищаємо таблиці (порядок важливий через зовнішні ключі)
  await db.delete(s.sessions);
  await db.delete(s.accounts);
  await db.delete(s.verifications);
  await db.delete(s.bookings);
  await db.delete(s.packages);
  await db.delete(s.trainerClients);
  await db.delete(s.workingHours);
  await db.delete(s.timeOff);
  await db.delete(s.trainerProfiles);
  await db.delete(s.users);

  /* ---------- Користувачі ---------- */
  const id = () => crypto.randomUUID();
  const [admin, olenaUser, andriiUser, maria, ihor, sofia] = await db
    .insert(s.users)
    .values([
      // emailVerified: це справжня пошта власниці, тож до неї можна прив'язати вхід через Google
      { id: id(), name: "Анастасія Гурська", email: "nastyagurska@gmail.com", role: "client", adminRole: "super_admin", emailVerified: true },
      { id: id(), name: "Олена Коваль", email: "olena@example.com", role: "trainer" },
      { id: id(), name: "Андрій Мельник", email: "andrii@example.com", role: "trainer" },
      { id: id(), name: "Марія Шевченко", email: "maria@example.com", phone: "+380501112233" },
      { id: id(), name: "Ігор Бондар", email: "ihor@example.com", phone: "+380671234567" },
      { id: id(), name: "Софія Ткаченко", email: "sofia@example.com", phone: "+380931112244" },
    ])
    .returning();

  /* ---------- Паролі (таблиця account) ---------- */
  // У базі зберігається лише ХЕШ пароля. Для тестових тренерів і клієнтів
  // пароль однаковий: DEMO_PASSWORD.
  const DEMO_PASSWORD = "Demo12345!";
  const demoHash = await hashPassword(DEMO_PASSWORD);
  const credential = (userId: string, password: string) => ({
    id: id(),
    userId,
    accountId: userId,
    providerId: "credential",
    password,
  });

  await db.insert(s.accounts).values(
    [olenaUser, andriiUser, maria, ihor, sofia].map((u) => credential(u.id, demoHash)),
  );

  // Пароль супер-адміна НЕ зберігаємо в коді: сайт публічний, а база спільна.
  // Задайте SEED_ADMIN_PASSWORD у .env.local, щоб мати змогу увійти як адмін.
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminPassword) {
    await db.insert(s.accounts).values(credential(admin.id, await hashPassword(adminPassword)));
  } else {
    console.log("ℹ️  SEED_ADMIN_PASSWORD не задано — вхід для супер-адміна не створено");
  }

  /* ---------- Тренери ---------- */
  const [olena, andrii] = await db
    .insert(s.trainerProfiles)
    .values([
      {
        userId: olenaUser.id,
        slug: "olena",
        specialization: "Функціональний тренінг",
        slotDurationMinutes: 60,
        isPublic: true, // видно в каталозі «Знайти тренера»
      },
      {
        userId: andriiUser.id,
        slug: "andrii",
        specialization: "Силові тренування",
        slotDurationMinutes: 90,
        slotStepMinutes: 30, // тренування можна починати кожні пів години
        isPublic: true,
      },
    ])
    .returning();

  await db.insert(s.workingHours).values([
    // Олена працює з обідньою перервою: 09:00–13:00 і 14:00–18:00
    ...[1, 2, 3, 4, 5].flatMap((weekday) => [
      { trainerId: olena.id, weekday, startTime: "09:00", endTime: "13:00" },
      { trainerId: olena.id, weekday, startTime: "14:00", endTime: "18:00" },
    ]),
    ...[1, 3, 5].map((weekday) => ({
      trainerId: andrii.id,
      weekday,
      startTime: "12:00",
      endTime: "20:00",
    })),
    { trainerId: andrii.id, weekday: 6, startTime: "10:00", endTime: "14:00" },
  ]);

  /* ---------- Хто до кого ходить ---------- */
  // Марія ходить до ОБОХ тренерів — один акаунт, два тренери
  await db.insert(s.trainerClients).values([
    { trainerId: olena.id, clientId: maria.id, note: "Ціль: підготовка до напівмарафону" },
    // Ігор тренується довше — індивідуальна тривалість 90 хв замість 60
    { trainerId: olena.id, clientId: ihor.id, sessionDurationMinutes: 90 },
    { trainerId: olena.id, clientId: sofia.id, note: "Після травми коліна, без стрибків" },
    { trainerId: andrii.id, clientId: maria.id },
  ]);

  /* ---------- Пакети ---------- */
  const today = todayInTimezone();
  const monthStart = `${today.slice(0, 7)}-01`; // перше число поточного місяця
  const nextMonthStart = `${addDays(monthStart, 32).slice(0, 7)}-01`;
  const monthEnd = addDays(nextMonthStart, -1); // останнє число поточного місяця

  const [mariaOlenaPkg, sofiaPkg, mariaAndriiPkg] = await db
    .insert(s.packages)
    .values([
      // Марія в Олени: 8 тренувань на цей місяць, оплачено
      {
        trainerId: olena.id,
        clientId: maria.id,
        kind: "with_expiry",
        totalSessions: 8,
        validFrom: monthStart,
        validUntil: monthEnd,
        priceUah: 4800,
        paymentStatus: "paid",
      },
      // Софія в Олени: 12 тренувань на 2 місяці, ще не оплачено
      {
        trainerId: olena.id,
        clientId: sofia.id,
        kind: "with_expiry",
        totalSessions: 12,
        validFrom: addDays(today, -3),
        validUntil: addDays(today, 57),
        priceUah: 6600,
        paymentStatus: "unpaid",
      },
      // Марія в Андрія: 10 тренувань без обмеження в часі
      {
        trainerId: andrii.id,
        clientId: maria.id,
        kind: "no_expiry",
        totalSessions: 10,
        validFrom: addDays(today, -20),
        priceUah: 7000,
        paymentStatus: "paid",
      },
    ])
    .returning();
  // Ігор платить за кожне тренування окремо — у нього немає пакета

  // Андрій бере вихідний через 5 днів — у цей день запис закритий
  await db.insert(s.timeOff).values({
    trainerId: andrii.id,
    startDate: addDays(today, 5),
    endDate: addDays(today, 5),
    note: "Змагання",
  });

  /* ---------- Записи ---------- */
  // at(-2, "10:00") = позавчора о 10:00 за Києвом
  const at = (daysFromToday: number, time: string) =>
    zonedDateTime(addDays(today, daysFromToday), time);
  const olenaSlot = (days: number, time: string) => {
    const startsAt = at(days, time);
    return { startsAt, endsAt: new Date(startsAt.getTime() + 60 * 60_000) };
  };
  const andriiSlot = (days: number, time: string) => {
    const startsAt = at(days, time);
    return { startsAt, endsAt: new Date(startsAt.getTime() + 90 * 60_000) };
  };

  await db.insert(s.bookings).values([
    // Марія в Олени: 3 відвідані, 1 скасоване, 2 заплановані
    { trainerId: olena.id, clientId: maria.id, packageId: mariaOlenaPkg.id, ...olenaSlot(-6, "10:00") },
    { trainerId: olena.id, clientId: maria.id, packageId: mariaOlenaPkg.id, ...olenaSlot(-4, "10:00") },
    {
      trainerId: olena.id,
      clientId: maria.id,
      packageId: mariaOlenaPkg.id,
      status: "cancelled",
      ...olenaSlot(-3, "11:00"),
    },
    { trainerId: olena.id, clientId: maria.id, packageId: mariaOlenaPkg.id, ...olenaSlot(-2, "10:00") },
    { trainerId: olena.id, clientId: maria.id, packageId: mariaOlenaPkg.id, ...olenaSlot(1, "10:00") },
    { trainerId: olena.id, clientId: maria.id, packageId: mariaOlenaPkg.id, ...olenaSlot(3, "10:00") },

    // Ігор в Олени: разові тренування, без пакета
    { trainerId: olena.id, clientId: ihor.id, ...olenaSlot(-5, "17:00") },
    { trainerId: olena.id, clientId: ihor.id, ...olenaSlot(2, "17:00") },

    // Софія в Олени: 1 відвідане, 1 заплановане
    { trainerId: olena.id, clientId: sofia.id, packageId: sofiaPkg.id, ...olenaSlot(-1, "12:00") },
    { trainerId: olena.id, clientId: sofia.id, packageId: sofiaPkg.id, ...olenaSlot(1, "12:00") },

    // Марія в Андрія
    { trainerId: andrii.id, clientId: maria.id, packageId: mariaAndriiPkg.id, ...andriiSlot(-4, "13:00") },
    { trainerId: andrii.id, clientId: maria.id, packageId: mariaAndriiPkg.id, ...andriiSlot(2, "13:00") },
  ]);

  console.log("✅ Тестові дані додано");
  console.log(`🔑 Тестовий вхід: olena@example.com / ${DEMO_PASSWORD} (тренер), maria@example.com / ${DEMO_PASSWORD} (клієнт)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
