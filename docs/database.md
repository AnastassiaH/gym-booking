# Бази даних: dev і prod, міграції

## Як влаштовано

| Оточення | База (Neon) | Де задано `DATABASE_URL` | Схема оновлюється |
| --- | --- | --- | --- |
| Локально (`npm run dev`) | гілка **dev** | `.env.local` | `npm run db:migrate` |
| Vercel Preview (PR) | гілка **dev** | Vercel → Environment Variables → Preview | автоматично під час деплою |
| Vercel Production | гілка **main** (прод) | Vercel → Environment Variables → Production | автоматично під час деплою |

- **Міграції** — SQL-файли в `drizzle/`, по одному на кожну зміну схеми. Вони комітяться разом з кодом і застосовуються по черзі. Які вже застосовані — база пам'ятає сама (таблиця `drizzle.__drizzle_migrations`).
- **Деплой** запускає `vercel-build`: спершу `scripts/migrate.ts` (нові міграції), потім `next build`. Якщо міграція впаде, деплой зупиниться, і сайт лишиться на старій версії.
- **`db:seed` і `db:reset`** стирають дані, тому працюють лише з `DATABASE_ENV=development` у `.env.local`. На Vercel цієї змінної немає.
- **`db:push` прибрано**: він змінює базу без історії змін, і змішувати його з міграціями не можна.

## Як змінювати схему (щоразу)

1. Змінити `src/db/schema.ts`.
2. `npm run db:generate -- --name коротка-назва` — Drizzle створить SQL-файл у `drizzle/`.
3. **Прочитати SQL.** Особливо `DROP` і `ALTER ... TYPE`: чи не втратяться дані? Якщо так — робимо expand → migrate → contract у кількох PR.
4. `npm run db:migrate` — застосувати на dev-базі, перевірити застосунок.
5. Закомітити `schema.ts` разом з папкою `drizzle/`. CI перевіряє, що міграцію не забули.
6. Після мерджу Vercel застосує міграцію на проді під час деплою.

Обмеження, яких Drizzle не описує в `schema.ts` (як `bookings_no_overlap`), — це «порожня» міграція: `npm run db:generate -- --custom --name назва`, і SQL пишемо руками.

## Одноразове налаштування (по кроках)

> Порядок важливий: спершу baseline на проді, потім гілка dev — тоді dev отримає копію вже з таблицею міграцій.

1. `git switch -c chore/db-environments` (якщо ще не на гілці).
2. **Baseline на проді.** У `.env.local` поки що прод-адреса (як зараз). Запустити:
   ```bash
   npm run db:baseline
   ```
   Має вивести `✔ 0000_baseline` і `✔ 0001_booking_no_overlap`. Скрипт нічого не змінює в таблицях — лише записує, що ці дві міграції вже відповідають базі.
3. **Гілка dev у Neon:** console.neon.tech → проєкт → **Branches** → **Create branch** → назва `dev`, parent `main` → Create. Безкоштовно: на Free-плані до 10 гілок на проєкт.
4. **Підключити локалку до dev:** на сторінці гілки `dev` → **Connect** → скопіювати адресу (pooled). У `.env.local`:
   ```
   DATABASE_URL=<адреса гілки dev>
   DATABASE_ENV=development
   ```
   Прод-адресу з `.env.local` прибрати — вона живе лише у Vercel.
5. **Перевірити, що dev-база збігається з міграціями:**
   ```bash
   npm run db:migrate   # має сказати «Схема бази актуальна», нічого не застосувавши
   npx drizzle-kit push --strict --verbose
   ```
   `push --strict` порівнює схему з базою й **питає дозволу** перед будь-якою зміною. Очікуємо «No changes detected». Якщо він щось пропонує — відповісти **No** і скинути вивід.
6. **Vercel → Settings → Environment Variables → `DATABASE_URL`:** Production — як було (main). Додати окреме значення для **Preview** — адресу гілки `dev`. `DATABASE_ENV` у Vercel не додавати.
7. Видалити старий скрипт: `git rm scripts/db-constraints.ts` (обмеження тепер у міграції `0001`).
8. Коміт, PR, мердж. У логах деплою на Vercel має бути `⏳ Міграції бази (production)…` і `✅ Схема бази актуальна`.

Після цього можна сміливо запускати `npm run db:seed` і E2E-тести: вони працюють з dev-базою, прод не зачіпають.
