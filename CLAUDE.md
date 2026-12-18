# Gym Booking — правила проєкту для AI-асистента

@AGENTS.md

## Про проєкт
Робочий інструмент для персональних тренерів: розклад, клієнти, пакети тренувань і онлайн-запис.
Клієнти записуються самі через публічну сторінку тренера, переносять і скасовують записи,
бачать історію тренувань і залишок у пакеті.

## Ролі
- `super_admin` — власниця продукту, бачить і керує всім, призначає адмінів
- `admin` — підтримка: бачить усе, допомагає користувачам, не керує адмінами
- `trainer` — свій кабінет: розклад, клієнти, пакети, записи
- `client` — свої записи, історія, залишок у пакеті; може ходити до кількох тренерів
- Роль admin/super_admin НІКОЛИ не видається під час реєстрації, лише вручну.
- Права перевіряються на сервері в кожній дії, а не лише приховуванням кнопок в UI.

## Авторизація
- Конфігурація: `src/lib/auth.ts` (лише сервер), клієнт: `src/lib/auth-client.ts`.
- Ендпоінти Better Auth: `src/app/api/auth/[...all]/route.ts`.
- Сесію на сервері отримуємо через `getSession` / `requireSession` / `requireRole` з `src/lib/session.ts`.
  Ці функції читають headers(), тож компоненти з ними мають бути в `<Suspense>`.
- Роль (`role`) не можна передати під час реєстрації (`input: false`): нові користувачі — `client`.
- Листи: `src/lib/email.ts` (SMTP Brevo: `SMTP_USER`, `SMTP_KEY`, `EMAIL_FROM`; без них — вивід у термінал).
  Надсилаємо через `after()` — після відповіді, щоб час відповіді не видавав, чи існує акаунт.
- Відновлення пароля: `/forgot-password` → лист → `/reset-password?token=…`; токен діє 1 год, після зміни — вихід з усіх сесій.
  Відповідь на запит однакова для будь-якого email (не розкриваємо, хто зареєстрований).
- Підтвердження email надсилається після реєстрації з паролем; статус і повторна відправка — у профілі.
- Вхід через Google (`socialProviders.google` у `src/lib/auth.ts`), ключі `GOOGLE_CLIENT_ID/SECRET`.
  Callback: `/api/auth/callback/google`. Прив'язка Google до наявного акаунта — лише для підтвердженого email.
  Новий тренер через Google: `newUserCallbackURL: "/onboarding"`.
- Доступ до кабінету тренера: власник або admin/super_admin — `requireTrainerAccess(slug)` на КОЖНІЙ сторінці кабінету.
- Тренер бачить лише своїх клієнтів: сторінка клієнта, який не пов'язаний з тренером, повертає 404.
- Роль `trainer` встановлює лише Server Action `createTrainerProfile` (`src/lib/actions/trainer.ts`)
  після заповнення анкети на `/onboarding`.

## Бізнес-правила
- Оплата: разове тренування (запис без пакета), пакет на N тренувань з терміном дії
  (`with_expiry`) або без терміну (`no_expiry`).
- Залишок у пакеті = total_sessions − кількість записів зі статусом `booked`.
- Клієнти без акаунта: тренер додає сам (`/dashboard/[slug]/clients/new`), email технічний `client-<id>@offline.invalid`
  (`src/lib/offline-clients.ts`), увійти під ними неможливо, листи їм не надсилаються. Записує їх тренер
  (`/dashboard/[slug]/clients/[clientId]/book`).
- `trainer_clients.self_booking`: тренер може вимкнути самозапис клієнту — тоді клієнт не може сам записатися
  чи перенести тренування (лише скасувати). Перевірка на сервері: `canSelfBook` у `src/lib/self-booking.ts`.
- Скасування НЕ списується з пакета; тренування можна перенести. Скасувати й перенести може і клієнт, і тренер
  (тоді клієнт отримує лист); перенесення зберігає тривалість запису.
- Записуватися можуть лише клієнти; вільність слоту перевіряється на сервері,
  а від одночасного запису захищають унікальний індекс (23505) і exclusion constraint
  `bookings_no_overlap` (23P01) → «час щойно зайняли». Перевірка: `isSlotTakenError` з `src/lib/db-errors.ts`.
- Графік тренера: кілька проміжків на день (перерви), крок запису `slotStepMinutes` (15/30/60),
  вихідні й відпустки в таблиці `time_off` (дати включно). Правила проміжків — `src/lib/schedule.ts`.
- Тривалість тренування: у тренера за замовчуванням (`slotDurationMinutes`), клієнту можна задати
  індивідуальну (`trainer_clients.session_duration_minutes`). Вільні слоти рахуються під тривалість клієнта;
  перенесення зберігає тривалість запису. Зміна графіка чи тривалості не змінює наявні записи.
- Клієнт може скасувати чи перенести лише СВІЙ активний запис, який ще не минув
  (перевірка в `src/lib/actions/client-bookings.ts`). Перенесення — лише до того самого тренера,
  власний запис при цьому не вважається зайнятим слотом (`excludeBookingId`).
- Вільні слоти рахує один модуль `src/lib/availability.ts` — і для сторінки, і для Server Actions.

## Стек
- Next.js 16 (App Router, Server Components, Server Actions), увімкнено Cache Components
- React 19, TypeScript (strict)
- Tailwind CSS 4
- PostgreSQL (Neon) + Drizzle ORM
- Zod для валідації даних форм
- Better Auth для авторизації (email/пароль; Google — наступний етап)
- Деплой: Vercel; CI: GitHub Actions (`.github/workflows/ci.yml`: lint, typecheck, test)
- Тести: Vitest

## Структура
- `src/app/` — сторінки та маршрути
- `src/app/dashboard/[slug]/(tabs)/` — кабінет тренера з вкладками: розклад (`/dashboard/[slug]`), `clients`, `history`, `settings`
- `src/app/dashboard/[slug]/clients/[clientId]/` — сторінка одного клієнта в кабінеті тренера
- `src/app/dashboard/[slug]/(tabs)/stats/` — статистика тренера (`getTrainerStats`; групування в часовому поясі тренера через `AT TIME ZONE`, `GROUP BY 1`)
- `src/app/dashboard/[slug]/bookings/[bookingId]/reschedule/` — перенесення тренування тренером
- `src/lib/actions/trainer-bookings.ts` — дії тренера: скасувати/перенести тренування клієнта (лист клієнту), нотатка про клієнта
- `src/lib/trainer-access.ts` — `findEditableTrainer` для серверних дій тренера (власник або адмін)
- `src/lib/trainer-dashboard.ts` — дані кабінету тренера і `requireTrainerAccess` (власник або адмін)
- `src/components/` — перевикористовувані UI-компоненти
- `src/lib/time.ts` — робота з часовими поясами
- `src/lib/slots.ts` — розрахунок вільних слотів (чиста функція, без бази)
- `src/app/t/[slug]/` — публічна сторінка тренера з записом
- `src/app/page.tsx` — головна лише для гостей і адмінів; решту одразу перенаправляє в кабінет (`getHomePath` у `src/lib/home.ts`)
- `src/app/trainers/` — «Мої тренери» для клієнта
- `src/app/find/` — каталог «Знайти тренера» (лише `trainer_profiles.is_public = true`; тренер вмикає це в налаштуваннях), пошук через `?q=` (ILIKE)
- `src/app/profile/` — профіль: фото, ім'я, телефон (`src/lib/actions/profile.ts`)
- `src/app/my/(tabs)/` — кабінет клієнта з вкладками: `/my` (найближчі), `/my/packages`, `/my/history`;
  `(tabs)` — група маршрутів зі спільним layout. `src/app/my/reschedule/[id]/` — перенесення запису (поза вкладками)
- Кожна сторінка сама перевіряє права (`requireRole`): layout не перевиконується при переході між вкладками.
- `src/lib/availability.ts` — вільний час тренера з бази (обгортка над `slots.ts`)
- `src/lib/db-errors.ts` — розпізнавання помилок бази (наприклад, 23505)
- `src/db/schema.ts` — схема бази даних (єдине джерело правди про таблиці)
- `src/db/index.ts` — підключення до бази
- `src/lib/` — бізнес-логіка та запити до бази (`data.ts` — читання, `actions/` — Server Actions для змін)
- `scripts/` — службові скрипти (seed)

## Файли (аватарки)
- Файли НЕ зберігаємо в базі: фото лежать у Vercel Blob, у `user.image` — лише URL.
- Фото стискаємо в браузері до 256×256 (WebP/JPEG) перед відправкою.
- На сервері тип перевіряємо за вмістом (`detectImageType`, магічні байти), а не за назвою чи MIME від браузера. SVG заборонено (XSS).
- Старе фото видаляємо з Blob після заміни.

## Правила коду
- Тільки TypeScript, без `any`. Типи таблиць беремо з `typeof table.$inferSelect`.
- За замовчуванням — Server Components. `"use client"` лише там, де потрібна інтерактивність.
- Запити до бази лише на сервері (у `src/lib`), ніколи в клієнтських компонентах.
- Функції, що читають свіжі дані з бази, викликають `await connection()` з `next/server`,
  а компоненти з такими даними обгортаються в `<Suspense>`.
- Зміни даних — через Server Actions з валідацією Zod.
- У файлах з `"use server"` експортуємо ЛИШЕ серверні дії (async-функції) і типи:
  кожен експорт стає ендпоінтом, який можна викликати з браузера. Допоміжні функції — в окремих модулях.
- Час зберігаємо в базі в UTC (`timestamptz`), показуємо користувачу в часовому поясі Europe/Kyiv.
- Захист від подвійного запису забезпечує унікальний індекс у базі, а не лише перевірка в коді.
- Тексти інтерфейсу українською, назви змінних і функцій англійською.
- Після змін запускати `npm run lint`, `npm run typecheck` і `npm test` (те саме запускає CI на кожен PR).
- Чисту логіку (без бази) покривати unit-тестами Vitest поруч з файлом: `slots.ts` → `slots.test.ts`.

## Команди
- `npm run dev` — локальний запуск
- `npm test` — unit-тести (Vitest), `npm run test:watch` — у режимі спостереження
- `npm run db:generate -- --name x` — створити міграцію зі змін у schema.ts; `npm run db:migrate` — застосувати нові міграції
- `npm run db:seed` — заповнити базу тестовими даними
- `npm run db:studio` — переглянути базу в браузері
- `npm run db:reset` — видалити всі таблиці (лише для розробки!)

## Пакети й оплати
- Статус оплати — `packages.payment_status` (unpaid → pending → paid). Дозволені переходи й хто їх робить — `src/lib/payment.ts` (чиста логіка, тести).
- Дії — `src/lib/actions/packages.ts`: createPackage, changePaymentStatus (тренер: confirm/reject/revoke), reportPayment (клієнт).
- Зміна статусу — compare-and-set: `UPDATE ... WHERE payment_status = <очікуваний>`; 0 рядків = хтось уже змінив.
- Колонку `is_paid` замінено на `payment_status` (expand → migrate → contract завершено).

## Тижневий календар тренера
- Вкладка «Розклад»: за замовчуванням тиждень (`?week=YYYY-MM-DD`, будь-яка дата зводиться до понеділка), `?view=list` — старий список.
- Логіка — чиста функція `buildWeek` у `src/lib/week.ts` (тести); дані — `getTrainerWeek`; вигляд — `components/WeekSchedule.tsx`.
- Головна для гостя використовує той самий `WeekSchedule` з демо-даними (`components/home/WeekPreview.tsx`), щоб лендинг збігався з реальним кабінетом.
- Шрифти: Manrope (текст), Unbounded (`font-display`, заголовки лендингу).

## Демо-кабінет
- Кнопка «Подивитися демо-кабінет» на головній → `startDemo` (`lib/actions/demo.ts`) → `prepareDemo` (`lib/demo.ts`) → вхід як демо-тренер → `/dashboard/demo`.
- Демо-користувачі мають email `@demo.invalid`. Скидання = видалити всіх користувачів цього домену (каскад) і створити свіжі дані відносно поточного тижня; не частіше ніж раз на 30 хв.
- Пароль демо-тренера не зберігається: HMAC від BETTER_AUTH_SECRET.
- Обмеження: Better Auth hook блокує зміну пароля/email/видалення акаунта/прив'язку Google; profile-дії відмовляють; `isPublic` для slug `demo` завжди false; `sendEmail` пропускає всі `.invalid`.

## Листи тренеру
- `lib/notify-trainer.ts`: notifyTrainer + тексти `trainerEmails` (booked / cancelled / moved). Викликаються з bookSlot, cancelBooking, rescheduleBooking; лист надсилається через after(), посилання веде на тиждень із тренуванням.

## E2E
- Playwright: `e2e/*.spec.ts`, конфіг `playwright.config.ts` (webServer = npm run dev, workers: 1 — демо-акаунт спільний). Тести не створюють реальних даних. У CI запускаються окремим job `e2e` (зібраний сайт + `npm run start`, база — гілка dev через секрет E2E_DATABASE_URL, свій E2E_AUTH_SECRET).

## Адмін-панель
- `/admin` (вкладки «Огляд», «Користувачі»), доступ — `requireAdmin` (admin, super_admin). Після входу адмін потрапляє сюди (`getHomePath`).
- Права — чисті функції `canBan` / `canChangeRole` у `lib/admin-permissions.ts` (тести). Сервер перевіряє їх у `lib/actions/admin.ts`, UI лише ховає кнопки.
- Блокування: `users.banned` + видалення всіх сесій; `databaseHooks.session.create.before` в auth.ts не дає створити нову сесію (пароль і Google).
- Права адміна — окрема колонка `users.admin_role` (null / admin / super_admin), роль (client/trainer) не змінюється: адмін зберігає свій кабінет і має ще «Адмін-панель» у шапці. Видає й забирає права лише супер-адмін (`canSetAdmin`).
- `adminLevel()` / `isAdmin()` — `lib/session-utils.ts`. Ролі admin/super_admin у колонці role прибрано (expand → migrate → contract завершено).
- Технічні акаунти (`.invalid`: офлайн-клієнти, демо) у статистиці й списках не показуються.

## Бази й міграції (див. docs/database.md)
- Локально й у Preview — гілка Neon `dev`, у Production — `main`. Прод-адреса лише у Vercel.
- Схема змінюється ЛИШЕ міграціями: `schema.ts` → `npm run db:generate -- --name ...` → перевірити SQL → `npm run db:migrate`. `db:push` прибрано.
- Деплой: `vercel-build` = `scripts/migrate.ts` + `next build`. CI падає, якщо схема змінена без міграції.
- `db:seed` / `db:reset` вимагають `DATABASE_ENV=development` (scripts/lib/guard.ts).
- Нестандартні обмеження (exclusion constraint) — custom-міграції (`drizzle/0001_booking_no_overlap.sql`).
- Демо: якщо вхід не вдався (демо створено з іншим BETTER_AUTH_SECRET), `startDemo` перестворює демо (`prepareDemo({ force: true })`) і входить знову.


## Telegram-бот
- Прив'язка: профіль → `connectTelegram` (одноразовий код у `users.telegram_link_code`, 15 хв) → `t.me/<бот>?start=<код>` → webhook `/api/telegram/webhook` (перевіряє заголовок-секрет) → `telegram-commands.ts` зберігає `telegram_chat_id`. `/stop` — відв'язати.
- Нагадування: Vercel Cron (`vercel.json`, щодня 15:00 UTC) → `/api/cron/reminders` (Bearer CRON_SECRET) → завтрашні тренування, `bookings.reminder_sent_at` проти дублів.
- Тренеру (дії клієнта): `notifyTrainer` — лист і Telegram. Клієнту (дії тренера): `notifyClient` у `trainer-bookings.ts` — Telegram, а лист лише якщо бот не підключений або надсилання не вдалося. Автор дії сповіщення не отримує.
- Перенесення скидає `reminderSentAt`, щоб нагадування прийшло про новий час.
- Env: TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME, TELEGRAM_WEBHOOK_SECRET, CRON_SECRET. Webhook реєструє `npm run telegram:webhook -- https://<домен>`.