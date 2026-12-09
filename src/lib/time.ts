// Робота з часом у часовому поясі тренера.
// У базі час зберігається в UTC, а показуємо й рахуємо — за Києвом.

export const DEFAULT_TIMEZONE = "Europe/Kyiv";

// Зсув часового поясу відносно UTC у хвилинах для конкретного моменту
// (взимку Київ = +120, влітку = +180)
function getOffsetMinutes(date: Date, timeZone: string) {
  const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(date)
    .find((p) => p.type === "timeZoneName")?.value;
  const match = part?.match(/GMT([+-])(\d{2}):(\d{2})/);
  if (!match) return 0;
  const sign = match[1] === "-" ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3]));
}

// "2026-12-10" + "18:00" за Києвом → об'єкт Date (момент у UTC)
export function zonedDateTime(dateStr: string, timeStr: string, timeZone = DEFAULT_TIMEZONE) {
  const asUtc = new Date(`${dateStr}T${timeStr}:00Z`);
  return new Date(asUtc.getTime() - getOffsetMinutes(asUtc, timeZone) * 60_000);
}

// Сьогоднішня дата в часовому поясі у форматі "YYYY-MM-DD"
export function todayInTimezone(timeZone = DEFAULT_TIMEZONE) {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());
}

// "2026-12-07" + 3 дні → "2026-12-10"
export function addDays(dateStr: string, days: number) {
  const date = new Date(`${dateStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// Початок поточного й наступного місяця в часовому поясі
export function currentMonthRange(timeZone = DEFAULT_TIMEZONE) {
  const [year, month] = todayInTimezone(timeZone).split("-").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  return {
    start: zonedDateTime(`${year}-${pad(month)}-01`, "00:00", timeZone),
    end: zonedDateTime(`${nextYear}-${pad(nextMonth)}-01`, "00:00", timeZone),
  };
}

// Гарне форматування дати для інтерфейсу: "ср, 10 груд., 18:00"
export function formatDateTime(date: Date, timeZone = DEFAULT_TIMEZONE) {
  return new Intl.DateTimeFormat("uk-UA", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDate(dateStr: string) {
  return new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${dateStr}T00:00:00Z`),
  );
}

// Дата моменту в часовому поясі у форматі "YYYY-MM-DD" (для групування по днях)
export function dateKeyInTimezone(date: Date, timeZone = DEFAULT_TIMEZONE) {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(date);
}

// Лише час: "18:00"
export function formatTime(date: Date, timeZone = DEFAULT_TIMEZONE) {
  return new Intl.DateTimeFormat("uk-UA", { timeZone, hour: "2-digit", minute: "2-digit" }).format(date);
}

// Заголовок дня в розкладі: "Сьогодні", "Завтра" або "пт, 11 груд."
export function formatDayLabel(dateKey: string, today: string) {
  if (dateKey === today) return "Сьогодні";
  if (dateKey === addDays(today, 1)) return "Завтра";
  return new Intl.DateTimeFormat("uk-UA", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${dateKey}T12:00:00Z`),
  );
}
