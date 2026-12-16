# Gym Booking

[![CI](https://github.com/AnastassiaH/gym-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/AnastassiaH/gym-booking/actions/workflows/ci.yml)

A booking and client management app for personal trainers. Trainers manage their schedule, clients and training packages in one place; clients book, reschedule and cancel sessions themselves.

**Live demo:** https://gym-booking-eight.vercel.app — click **“Подивитися демо-кабінет”** to open a trainer dashboard with sample data, no sign-up needed.

**Stack:** Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL (Neon) · Drizzle ORM · Better Auth · Vitest · Playwright · Vercel

---

## Features

**For trainers**
- Weekly calendar with bookings, free time, breaks and days off (day view on mobile)
- Working hours with breaks, booking step, vacations, per-client session length
- Client pages with tabs: overview, packages, history; private notes about clients
- Offline clients without an account; per-client self-booking switch
- Training packages with payment status: unpaid → pending confirmation → paid
- Statistics: sessions per month, busiest weekdays
- Email notifications when a client books, reschedules or cancels

**For clients**
- Public trainer page with free slots and online booking
- Reschedule or cancel (cancelled sessions are not deducted from a package)
- Upcoming sessions, history, packages, “I've paid” button

**Accounts and admin**
- Email + password and Google sign-in, email verification, password reset
- Admin panel: stats, live user search, user cards, bans
- Admin rights are separate from the role: a client or trainer can also be an admin; only the super admin grants them
- One-click demo account that resets itself and can't change credentials

## Engineering highlights

- **Double-booking protection in the database**, not only in code: a PostgreSQL exclusion constraint on overlapping time ranges (`btree_gist`)
- **Server-side permission checks** in every Server Action; pure, unit-tested permission rules (`canBan`, `canSetAdmin`)
- **Compare-and-set updates** for payment status, so two concurrent clicks can't overwrite each other
- **Migrations with zero downtime**: twice replaced a column using expand → migrate → contract
- **Separate databases**: Neon branch `dev` for local work, `main` for production, automatic branches for preview deployments
- **Migrations run on deploy** before the build; a failed migration stops the deploy and the old version keeps running
- **Emails are sent after the response** (`after()`), so the response time doesn't reveal whether an account exists
- **Accessibility**: keyboard focus, `aria-current` navigation, native `<dialog>` modals, labels on every control

## Testing and CI

- **Unit tests** (Vitest) for pure logic: free slots, weekly calendar, payment state machine, admin permissions
- **E2E tests** (Playwright) for the landing page (desktop and mobile), auth and the demo dashboard
- **GitHub Actions** on every pull request: lint, type check, unit tests, and a check that migrations match the schema

## Tech stack

| Area | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions, Cache Components) |
| Language | TypeScript (strict) |
| UI | React 19, Tailwind CSS 4 |
| Database | PostgreSQL on Neon |
| ORM and migrations | Drizzle ORM, drizzle-kit |
| Auth | Better Auth (email + password, Google OAuth) |
| Validation | Zod |
| Email / files | Brevo SMTP / Vercel Blob |
| Tests | Vitest, Playwright |
| Hosting and CI | Vercel, GitHub Actions |

## Data model

```
user ──< trainer_profiles ──< working_hours, time_off
  │            │
  │            ├──< trainer_clients >── user (client)
  │            ├──< packages ────────── user (client)
  │            └──< bookings ────────── user (client)
  │                    └── package (optional)
```

- **user** — everyone in the system: role `client` or `trainer`, optional `admin_role` (`admin`, `super_admin`)
- **trainer_profiles** — trainer settings: specialization, session length, booking step, public page slug, time zone
- **trainer_clients** — who trains with whom (many-to-many), notes and per-client settings
- **packages** — prepaid sessions with payment status; remaining = total − active bookings
- **bookings** — sessions; overlapping active bookings are rejected by the database

## AI-assisted development

Built together with AI coding agents. [`CLAUDE.md`](CLAUDE.md) describes the stack, conventions, business and security rules, so generated code follows the project's patterns.

How I review AI-generated code:
- read every diff before committing and ask for explanations of anything unclear
- run lint, type checks and tests; test features by hand and check the data in Drizzle Studio
- keep changes small so each one can be reviewed properly

---

## Getting started

```bash
npm install
cp .env.example .env.local   # DATABASE_URL of a Neon *dev* branch, never production
npm run db:migrate           # create tables
npm run db:seed              # add test data
npm run dev                  # http://localhost:3000
```

Database environments and the migration workflow are described step by step in [docs/database.md](docs/database.md).

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run lint` / `npm run typecheck` | Code quality checks |
| `npm test` / `npm run test:e2e` | Unit tests / E2E tests |
| `npm run db:generate -- --name x` | Create a migration from schema changes |
| `npm run db:migrate` | Apply pending migrations (also runs on every Vercel deploy) |
| `npm run db:seed` / `npm run db:reset` | Test data / drop all tables (dev database only) |
| `npm run db:studio` | Browse the database in Drizzle Studio |

---

Built by [Anastasiia Hurska](https://www.linkedin.com/in/anastasiia-hurska-829332110/)
