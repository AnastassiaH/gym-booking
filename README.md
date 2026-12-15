# Gym Booking

[![CI](https://github.com/AnastassiaH/gym-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/AnastassiaH/gym-booking/actions/workflows/ci.yml)

A booking and client management tool for personal trainers.

Trainers manage their schedule, clients and training packages in one place. Clients book, reschedule and cancel sessions themselves and always see their training history and how many sessions are left in their package.

> 🚧 **Work in progress.** The project is being built step by step. See the [roadmap](#roadmap) below.

**Live demo:** _coming soon_ · **Stack:** Next.js 16 · React 19 · TypeScript · PostgreSQL · Drizzle ORM · Tailwind CSS · Vercel

---

## Features

### ✅ Done
- **Trainer dashboard** with per-client statistics:
  - sessions attended this month and in total
  - upcoming sessions and the next session date
  - active package: sessions left, expiry date, payment status
- **Training packages**: with an expiry date, without an expiry date, or pay-per-session
- **Many-to-many trainer ↔ client relationship**: one client account can train with several trainers
- **Double-booking protection at the database level** (partial unique index on active bookings)
- **Time zone–aware dates**: stored in UTC, displayed in the trainer's time zone (Europe/Kyiv)
- **Automatic deployments** to Vercel on every push to `main`

### 🛠 Roadmap
- [x] Authentication with Better Auth: email + password, sessions in HttpOnly cookies
- [x] Google sign-in (OAuth 2.0 / OpenID Connect) with safe account linking
- [x] Trainer catalog with search (opt-in for trainers)
- [x] Email verification, password reset and password change (emails via Brevo SMTP)
- [x] Profile page: name, phone and avatar upload (Vercel Blob, client-side resize, server-side file type check)
- [x] Flexible trainer schedule: breaks during the day, booking step (15/30/60 min), days off and vacations, per-client session length
- [x] Overlap protection in PostgreSQL with an exclusion constraint (`btree_gist`), not only in application code
- [x] Trainer actions: cancel or reschedule a client session (client gets an email), private notes about clients
- [x] Trainer statistics: KPI tiles and accessible charts (sessions per month, busiest weekdays)
- [x] Offline clients: trainer adds clients without an account, books sessions for them, and can turn off self-booking per client
- [ ] Package management and payments: trainer creates packages, client reports a payment, trainer confirms it
- [x] Roles: `super_admin`, `admin`, `trainer`, `client`, with server-side permission checks (trainer sees only their own dashboard)
- [x] Role selection on sign-up and trainer onboarding (profile, session length, working hours)
- [x] Public trainer page with free slots for the next 7 days and online booking
- [x] Rescheduling and cancellation (cancelled sessions are not deducted from a package)
- [x] Client dashboard: upcoming sessions, remaining sessions in packages, history
- [x] CI with GitHub Actions: lint, type check and unit tests on every pull request
- [ ] Admin panel

---

## Tech stack

| Area | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Cache Components) |
| Language | TypeScript (strict) |
| UI | React 19, Tailwind CSS 4 |
| Database | PostgreSQL on Neon (serverless) |
| ORM | Drizzle ORM + drizzle-kit (schema, migrations, Drizzle Studio) |
| Validation | Zod |
| Hosting | Vercel |

## Data model

```
user ──< trainer_profiles ──< working_hours
  │            │
  │            ├──< trainer_clients >── user (client)
  │            ├──< packages ────────── user (client)
  │            └──< bookings ────────── user (client)
  │                    └── package (optional)
```

- **user** — every person in the system, with a role (`super_admin`, `admin`, `trainer`, `client`)
- **trainer_profiles** — trainer settings: specialization, session length, public page slug, time zone
- **trainer_clients** — who trains with whom (many-to-many)
- **packages** — prepaid sessions; remaining = total − active bookings (cancellations are not deducted)
- **bookings** — sessions; a partial unique index prevents two active bookings in the same slot

Client statistics are calculated in a single SQL query using `GROUP BY` with `COUNT(*) FILTER (WHERE …)`, see [`src/lib/data.ts`](src/lib/data.ts).

---

## AI-assisted development

This project is built together with an AI coding agent (Claude). The goal is to use AI as a tool while staying in full control of the code.

**Project rules for the agent.** [`CLAUDE.md`](CLAUDE.md) describes the stack, folder structure, code conventions, business rules and security rules (for example: admin roles are never granted on sign-up, permissions are always checked on the server). The agent reads it before every task, so the generated code follows the project's conventions.

**How I review agent code:**
- I read every diff before committing
- I run lint and type checks (`npm run lint`, `npm run typecheck`)
- I test the feature locally and verify the data in Drizzle Studio
- I ask the agent to explain any part I don't fully understand
- I keep changes small so each one can be reviewed properly

---

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Add your database connection string (a Neon *dev* branch, never production)
cp .env.example .env.local   # then paste DATABASE_URL and keep DATABASE_ENV=development

# 3. Create tables and add test data
npm run db:migrate
npm run db:seed

# 4. Start the dev server
npm run dev                  # http://localhost:3000
```

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run lint` / `npm run typecheck` | Code quality checks |
| `npm run db:generate -- --name x` | Create a migration from schema changes |
| `npm run db:migrate` | Apply pending migrations (also runs on every Vercel deploy) |
| `npm run db:seed` | Fill the database with test data |
| `npm run db:studio` | Browse the database in Drizzle Studio |
| `npm run db:reset` | Drop all tables (development only) |

---

Built by [Anastasiia Hurska](https://www.linkedin.com/in/anastasiia-hurska-829332110/)

### Пакети й оплати
Тренер додає клієнту пакет (кількість тренувань, ціна, термін дії). Клієнт натискає «Я оплатив(ла)» — тренер отримує лист і банер у розкладі, після чого підтверджує або відхиляє оплату. Клієнт отримує лист про результат.

### Тижневий календар
Тренер бачить тиждень сіткою: записи, вільний час, перерви, вихідні й лінію «зараз». Можна гортати тижні або перемкнутися на список.

### Демо без реєстрації
На головній є кнопка «Подивитися демо-кабінет»: вхід як тестовий тренер з клієнтами, записами, пакетами й статистикою. Дані оновлюються кожні 30 хвилин, листи не надсилаються.

### E2E-тести (Playwright)
```bash
npx playwright install chromium   # один раз: завантажити браузер
npm run test:e2e                  # запуск (сам підніме dev-сервер)
npm run test:e2e:ui               # інтерактивний режим з переглядом кроків
```
Тести перевіряють головну (на десктопі й телефоні), вхід і демо-кабінет. Реальних користувачів не створюють — база спільна з продом.

### Адмін-панель
Статистика (користувачі, тренери, тренування за місяць), список тренерів, пошук користувачів з фільтром за роллю, блокування (з причиною) і видача прав адміна супер-адміном.

### Бази даних і міграції
Дві бази (гілки Neon): `dev` для розробки й `main` для проду. Зміни схеми — через міграції Drizzle в `drizzle/`, які Vercel застосовує під час деплою. Детально й покроково: [docs/database.md](docs/database.md).

