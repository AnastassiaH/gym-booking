import { Suspense } from "react";
import { TabNav } from "@/components/TabNav";
import { formatDuration } from "@/lib/schedule";
import { requireTrainerAccess } from "@/lib/trainer-dashboard";

// Заголовок кабінету і вкладки. Права перевіряє і layout, і кожна сторінка:
// layout не перевиконується при переході між вкладками, тож лише на нього покладатися не можна.
async function DashboardHeader({ params }: { params: LayoutProps<"/dashboard/[slug]">["params"] }) {
  const { slug } = await params;
  const { trainer } = await requireTrainerAccess(slug);
  const base = `/dashboard/${slug}`;

  return (
    <>
      <h1 className="font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">Кабінет: {trainer.name}</h1>
      <p className="mt-2 mb-6 text-zinc-500">
        {trainer.specialization ? `${trainer.specialization} · ` : ""}тренування {formatDuration(trainer.slotDurationMinutes)}
      </p>
      <TabNav
        label="Розділи кабінету"
        tabs={[
          { href: base, label: "Розклад" },
          { href: `${base}/clients`, label: "Клієнти" },
          { href: `${base}/history`, label: "Історія" },
          { href: `${base}/stats`, label: "Статистика" },
          { href: `${base}/settings`, label: "Налаштування" },
        ]}
      />
    </>
  );
}

export default function DashboardLayout({ children, params }: LayoutProps<"/dashboard/[slug]">) {
  // Ширше за інші сторінки: тижневий календар має 7 колонок
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <Suspense fallback={<h1 className="mb-6 font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">Кабінет</h1>}>
        <DashboardHeader params={params} />
      </Suspense>
      {children}
    </main>
  );
}
