"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type Tab = { href: string; label: string };

// Вкладки-посилання (кабінет клієнта і кабінет тренера).
// Це навігація між сторінками, тому <nav> + aria-current, а не ARIA role="tablist" —
// той для перемикання панелей на одній сторінці.
export function TabNav({ tabs, label }: { tabs: Tab[]; label: string }) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className="mb-8 border-b border-zinc-200 dark:border-zinc-800">
      <ul className="-mb-px flex gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`block border-b-2 px-4 py-2 text-sm whitespace-nowrap transition ${
                  isActive
                    ? "border-emerald-500 font-medium text-emerald-700 dark:text-emerald-300"
                    : "border-transparent text-zinc-500 hover:text-emerald-600"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
