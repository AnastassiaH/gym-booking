import Link from "next/link";

// Рядок "назад" під шапкою. Ширина як у шапки (max-w-6xl), тому посилання
// стоїть біля лівого краю під логотипом, а не всередині вузької колонки контенту.
export function BackLink({ href = "/", children = "На головну" }: { href?: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 pt-6">
      <Link
        href={href}
        className="inline-flex items-center gap-1 rounded-lg py-1 text-sm text-zinc-500 transition hover:text-emerald-600"
      >
        <span aria-hidden="true">←</span> {children}
      </Link>
    </div>
  );
}
