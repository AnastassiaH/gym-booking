// Чиста логіка для статистики (без бази) — покрита unit-тестами.

// Останні n місяців, включно з поточним: ["2026-07", …, "2026-12"]
export function lastMonths(today: string, n: number) {
  const [year, month] = today.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const date = new Date(Date.UTC(year, month - 1 - (n - 1 - i), 1));
    return date.toISOString().slice(0, 7);
  });
}

// "2026-12" → "груд."
export function formatMonthShort(month: string) {
  return new Intl.DateTimeFormat("uk-UA", { month: "short", timeZone: "UTC" }).format(new Date(`${month}-15T12:00:00Z`));
}

// Частка у відсотках, без ділення на нуль
export function percent(part: number, total: number) {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}
