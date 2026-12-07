# Gym Booking

Сервіс онлайн-запису на тренування до тренера.

**Стек:** Next.js 16 · React 19 · TypeScript · Tailwind CSS · PostgreSQL (Neon) · Drizzle ORM

## Локальний запуск

1. Встановіть залежності: `npm install`
2. Скопіюйте `.env.example` у `.env.local` і вставте `DATABASE_URL` з Neon
3. Створіть таблиці: `npm run db:push`
4. Додайте тестові дані: `npm run db:seed`
5. Запустіть: `npm run dev` і відкрийте http://localhost:3000
