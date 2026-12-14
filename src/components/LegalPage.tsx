import { BackLink } from "./BackLink";

// Спільна розмітка для юридичних сторінок
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <BackLink />
      <main className="mx-auto w-full max-w-2xl px-6 pt-6 pb-12">
        <h1 className="font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm text-zinc-500">Оновлено: {updated}</p>
        <div className="mt-8 space-y-6 leading-relaxed [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
          {children}
        </div>
      </main>
    </>
  );
}
