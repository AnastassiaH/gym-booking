"use client";

import { useId, useState } from "react";

export type Column = { label: string; value: number; tooltip: string };

type ColumnChartProps = {
  title: string;
  description?: string;
  columns: Column[];
  valueLabel: string; // заголовок колонки значень у табличному вигляді
};

// Стовпчиковий графік однієї серії на HTML/CSS.
// Одна серія — тому без легенди: що показано, каже заголовок.
// Стовпчики ≤ 24px з заокругленим верхом, значення над стовпчиком, підказка при наведенні/фокусі,
// а для скрінрідерів і копіювання — той самий набір даних таблицею.
export function ColumnChart({ title, description, columns, valueLabel }: ColumnChartProps) {
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...columns.map((c) => c.value), 1);

  return (
    <figure className="rounded-2xl border border-zinc-300 p-5 dark:border-zinc-700">
      <figcaption className="mb-4">
        <p className="font-semibold">{title}</p>
        {description && <p className="text-sm text-zinc-500">{description}</p>}
      </figcaption>

      <div className="relative">
        <div className="flex h-44 items-end gap-0.5 border-b border-zinc-200 dark:border-zinc-800" role="list" aria-label={title}>
          {columns.map((column, index) => {
            const height = (column.value / max) * 100;
            return (
              <div
                key={column.label}
                role="listitem"
                tabIndex={0}
                aria-label={column.tooltip}
                aria-describedby={active === index ? `${id}-tip` : undefined}
                onPointerEnter={() => setActive(index)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                // Зона наведення — уся колонка, а не лише тонкий стовпчик
                className="relative flex h-full flex-1 cursor-default flex-col items-center justify-end rounded-md outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <span className="mb-1 text-xs text-zinc-600 tabular-nums dark:text-zinc-400">{column.value}</span>
                <span
                  aria-hidden="true"
                  style={{ height: `${height}%` }}
                  className={`w-full max-w-6 rounded-t-[4px] transition-colors ${
                    active === index ? "bg-emerald-700 dark:bg-emerald-400" : "bg-emerald-600 dark:bg-emerald-500"
                  }`}
                />
              </div>
            );
          })}
        </div>

        <div className="mt-2 flex gap-0.5" aria-hidden="true">
          {columns.map((column) => (
            <span key={column.label} className="flex-1 text-center text-xs text-zinc-500 capitalize">
              {column.label}
            </span>
          ))}
        </div>

        {active !== null && (
          <div
            id={`${id}-tip`}
            role="tooltip"
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
            style={{ left: `${((active + 0.5) / columns.length) * 100}%` }}
          >
            {columns[active].tooltip}
          </div>
        )}
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-zinc-500 hover:text-emerald-600">Показати таблицею</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="text-zinc-500">
              <th className="py-1 font-normal">Період</th>
              <th className="py-1 text-right font-normal">{valueLabel}</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((column) => (
              <tr key={column.label} className="border-t border-zinc-200 dark:border-zinc-800">
                <td className="py-1 capitalize">{column.label}</td>
                <td className="py-1 text-right tabular-nums">{column.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
