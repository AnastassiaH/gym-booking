"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { toTime } from "@/lib/slots";

// Варіанти часу через кожні 15 хв: 05:00, 05:15 … 23:45
const TIME_OPTIONS = Array.from({ length: (24 - 5) * 4 }, (_, i) => toTime(5 * 60 + i * 15));

type TimeSelectProps = {
  value: string;
  onChange: (value: string) => void;
  "aria-label": string;
};

// Власний випадний список часу. Системний <select> малює операційна система,
// і його висоту обмежити не можна — тут меню компактне (≈6 рядків) і в стилі сайту.
// Доступність за патерном ARIA "select-only combobox": role="combobox" + role="listbox".
export function TimeSelect({ value, onChange, ...props }: TimeSelectProps) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0); // який пункт підсвічений клавіатурою

  // Якщо збережений час не з кроком 15 хв (наприклад, 09:10) — показуємо і його
  const options = TIME_OPTIONS.includes(value) ? TIME_OPTIONS : [...TIME_OPTIONS, value].sort();

  function openList() {
    setActive(Math.max(0, options.indexOf(value)));
    setOpen(true);
  }

  function choose(index: number) {
    onChange(options[index]);
    setOpen(false);
  }

  // Підсвічений пункт завжди в полі зору (при відкритті — обраний час по центру)
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  // Клік поза меню закриває його
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function onKeyDown(e: KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      PageDown: Math.min(active + 4, last),
      PageUp: Math.max(active - 4, 0),
      Home: 0,
      End: last,
    };
    if (e.key in moves) {
      e.preventDefault();
      setActive(moves[e.key]);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(active);
    } else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative w-28">
      <button
        type="button"
        role="combobox"
        aria-label={props["aria-label"]}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`flex w-full items-center justify-between rounded-lg border bg-transparent py-1.5 pr-2 pl-3 text-sm tabular-nums outline-none transition ${
          open ? "border-emerald-500" : "border-zinc-300 hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-500"
        } focus-visible:border-emerald-500`}
      >
        {value}
        <svg
          className={`text-zinc-500 transition ${open ? "rotate-180" : ""}`}
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-label={props["aria-label"]}
          className="absolute top-full left-0 z-20 mt-1 max-h-56 w-full overflow-y-auto overscroll-contain rounded-lg border border-zinc-300 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
        >
          {options.map((time, index) => {
            const selected = time === value;
            return (
              <li
                key={time}
                id={`${id}-${index}`}
                data-index={index}
                role="option"
                aria-selected={selected}
                // mousedown замість click: вибір спрацьовує до того, як кнопка втратить фокус
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(index);
                }}
                onMouseEnter={() => setActive(index)}
                className={`flex cursor-pointer items-center justify-between px-3 py-1.5 text-sm tabular-nums ${
                  index === active ? "bg-zinc-100 dark:bg-zinc-800" : ""
                } ${selected ? "font-medium text-emerald-600" : ""}`}
              >
                {time}
                {selected && <span aria-hidden="true">✓</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
