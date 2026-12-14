"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Мобільне меню: на вузьких екранах навігація ховається за кнопкою «Меню».
// Закривається після переходу на іншу сторінку, по Esc і повторним натисканням.
export function MobileMenu({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);

  // Перейшли на іншу сторінку — закриваємо меню (оновлення стану під час рендеру, без зайвого ефекту)
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        Меню
      </button>
      {open && (
        <>
          {/* Легке затемнення сторінки під меню (не над шапкою); клік — закрити */}
          <div aria-hidden="true" onClick={() => setOpen(false)} className="fixed inset-x-0 bottom-0 top-14 z-30 bg-black/25 dark:bg-black/50" />
          {/* Панель на всю ширину одразу під шапкою — як продовження шапки, а не окреме вікно */}
          <div
            id="mobile-menu"
            className="absolute inset-x-0 top-full z-40 border-b border-zinc-200 bg-white px-4 pt-2 pb-4 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
          >
            {children}
          </div>
        </>
      )}
    </>
  );
}
