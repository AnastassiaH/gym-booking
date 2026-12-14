type StatTileProps = {
  label: string;
  value: string | number;
  // Зміна відносно попереднього періоду; up = чи зростання — це добре
  delta?: { value: number; period: string };
  hint?: string;
};

// Плитка з однією ключовою цифрою (KPI)
export function StatTile({ label, value, delta, hint }: StatTileProps) {
  return (
    <div className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
      {delta && delta.value !== 0 && (
        <p className={`mt-1 text-xs ${delta.value > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}>
          {/* Стрілка + знак: напрямок видно не лише кольором */}
          {delta.value > 0 ? "▲ +" : "▼ "}
          {delta.value} {delta.period}
        </p>
      )}
      {delta && delta.value === 0 && <p className="mt-1 text-xs text-zinc-500">як і {delta.period}</p>}
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}
