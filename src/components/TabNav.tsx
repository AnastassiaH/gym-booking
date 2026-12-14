"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type Tab = { href: string; label: string };

const FADE = "2.5rem";

// Вкладки-посилання (кабінет клієнта, тренера, адмін-панель).
// Це навігація між сторінками, тому <nav> + aria-current, а не ARIA role="tablist" —
// той для перемикання панелей на одній сторінці.
export function TabNav({ tabs, label }: { tabs: Tab[]; label: string }) {
  const pathname = usePathname();
  const listRef = useRef<HTMLUListElement>(null);
  // З якого боку ще є приховані вкладки — там і показуємо затухання
  const [fade, setFade] = useState({ left: false, right: false });

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const update = () =>
      setFade({
        left: list.scrollLeft > 1,
        right: list.scrollLeft + list.clientWidth < list.scrollWidth - 1,
      });

    // Активна вкладка має бути видно одразу (наприклад, «Налаштування» в кінці списку)
    list.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
    update();

    list.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update); // поворот телефона, зміна ширини вікна
    observer.observe(list);
    return () => {
      list.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [pathname]);

  const mask =
    fade.left || fade.right
      ? `linear-gradient(to right, ${fade.left ? `transparent, black ${FADE}` : "black"}, ${
          fade.right ? `black calc(100% - ${FADE}), transparent` : "black"
        })`
      : undefined;

  return (
    <nav aria-label={label} className="mb-8 border-b border-zinc-200 dark:border-zinc-800">
      {/* На вузьких екранах вкладки прокручуються вбік; затухання — лише з того боку, де є ще вкладки */}
      <ul
        ref={listRef}
        className="-mb-px flex gap-1 overflow-x-auto [scrollbar-width:none]"
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      >
        {tabs.map((tab, i) => {
          // Активна й на вкладених сторінках (/admin/users/123 → «Користувачі»), крім першої — вона коренева
          const isActive = pathname === tab.href || (i > 0 && pathname.startsWith(`${tab.href}/`));
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`block border-b-2 px-3 py-2 text-sm whitespace-nowrap transition sm:px-4 ${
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
