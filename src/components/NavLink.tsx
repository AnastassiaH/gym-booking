"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Посилання в шапці, яке підсвічується, коли ми на відповідній сторінці
// variant="menu" — на всю ширину, для мобільного меню
export function NavLink({ href, children, variant = "inline" }: { href: string; children: React.ReactNode; variant?: "inline" | "menu" }) {
  const pathname = usePathname();
  // Активне і на вкладених сторінках (/my/history → "Мої тренування"), крім головної
  const isActive = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`rounded-lg text-sm transition ${variant === "menu" ? "block px-3 py-2.5 text-base" : "px-3 py-1.5"} ${
        isActive
          ? "bg-emerald-50 font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"
          : "text-zinc-600 hover:text-emerald-600 dark:text-zinc-300"
      }`}
    >
      {children}
    </Link>
  );
}
