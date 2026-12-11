import Link from "next/link";

// Футер з юридичними сторінками. Google перевіряє, що посилання на політику
// конфіденційності доступне з головної, — без цього не можна опублікувати вхід через Google.
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-4 text-sm text-zinc-500">
        {/* Рік статичний: з Cache Components new Date() у спільному layout зробив би всі сторінки динамічними */}
        <span>© 2026 Gym Booking</span>
        <nav aria-label="Юридична інформація" className="flex gap-4">
          <Link href="/privacy" className="hover:text-emerald-600">
            Політика конфіденційності
          </Link>
          <Link href="/terms" className="hover:text-emerald-600">
            Умови користування
          </Link>
        </nav>
      </div>
    </footer>
  );
}
