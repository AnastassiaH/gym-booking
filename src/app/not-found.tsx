import Link from "next/link";

// Сторінка 404: неіснуюча адреса або notFound() у коді (наприклад, чужий запис чи клієнт)
export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center px-6 py-16 text-center">
      <p className="text-5xl font-bold text-emerald-600">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold tracking-tight">Сторінку не знайдено</h1>
      <p className="mt-2 text-zinc-500">Можливо, посилання застаріло або сторінку видалили.</p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white transition hover:bg-emerald-700"
      >
        На головну
      </Link>
    </main>
  );
}
