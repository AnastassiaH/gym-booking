import { TabNav } from "@/components/TabNav";

const TABS = [
  { href: "/my", label: "Найближчі" },
  { href: "/my/packages", label: "Пакети" },
  { href: "/my/history", label: "Історія" },
];

// Спільна обгортка вкладок кабінету клієнта.
// (tabs) — група маршрутів: на URL не впливає, лише об'єднує сторінки під один layout.
// Права перевіряє кожна сторінка: layout не перевиконується при переході між вкладками.
export default function MyLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="mb-6 font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">Мої тренування</h1>
      <TabNav tabs={TABS} label="Розділи кабінету" />
      {children}
    </main>
  );
}
