import { Suspense } from "react";
import { TabNav } from "@/components/TabNav";

const TABS = [
  { href: "/admin", label: "Огляд" },
  { href: "/admin/users", label: "Користувачі" },
];

// Адмін-панель. Права перевіряє кожна сторінка (requireAdmin): layout не перевиконується
// при переході між вкладками, тож покладатися лише на нього не можна.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight sm:text-3xl">Адмін-панель</h1>
      {/* TabNav читає адресу (usePathname). На динамічних сторінках (/admin/users/[userId]) вона відома
          лише під час запиту, тому — у Suspense; поки що показуємо порожню смугу такої ж висоти */}
      <Suspense fallback={<div className="mb-8 h-[37px] border-b border-zinc-200 dark:border-zinc-800" />}>
        <TabNav tabs={TABS} label="Розділи адмін-панелі" />
      </Suspense>
      {children}
    </main>
  );
}
