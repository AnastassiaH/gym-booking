import Link from "next/link";
import { toTime } from "@/lib/slots";
import { formatDayLabel } from "@/lib/time";
import { weekRange, type WeekDay } from "@/lib/week";

type Props = {
  days: WeekDay[];
  // Без slug записи не клікабельні (приклад на головній)
  slug?: string;
  today: string;
  nowMinutes: number;
};

const HOUR_HEIGHT = 56; // px на годину

const WEEKDAY = new Intl.DateTimeFormat("uk-UA", { weekday: "short", timeZone: "UTC" });
const DAY_NUMBER = new Intl.DateTimeFormat("uk-UA", { day: "numeric", timeZone: "UTC" });
const noon = (date: string) => new Date(`${date}T12:00:00Z`);

// Календар на тиждень: колонки-дні, по вертикалі — час.
// Записи й вільний час позиціонуються абсолютно за хвилинами від початку сітки.
export function WeekSchedule({ days, slug, today, nowMinutes }: Props) {
  const range = weekRange(days);
  const total = range.end - range.start;
  const hours = Array.from({ length: total / 60 }, (_, i) => range.start + i * 60);
  const top = (m: number) => ((m - range.start) / total) * 100;
  const height = (from: number, to: number) => ((to - from) / total) * 100;

  return (
    // relative: абсолютні елементи всередині (sr-only у шапці днів, лінія "зараз") позиціонуються
    // відносно цього контейнера й обрізаються прокруткою. Без нього прихований текст днів за краєм
    // екрана розтягував усю сторінку на телефоні.
    <div className="relative overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
      <div
        className="grid"
        // На вузьких екранах тиждень прокручується вбік, а не стискається
        style={{ gridTemplateColumns: `3.5rem repeat(${days.length}, 1fr)`, minWidth: days.length > 5 ? 760 : undefined }}
      >
        {/* Шапка: дні тижня */}
        <div className="border-b border-zinc-200 dark:border-zinc-800" />
        {days.map((day) => (
          <div
            key={day.date}
            className={`border-b border-l border-zinc-200 px-2 py-2 text-center dark:border-zinc-800 ${
              day.isPast ? "text-zinc-400" : ""
            }`}
          >
            <p className="text-xs text-zinc-500">{WEEKDAY.format(noon(day.date))}</p>
            <p
              className={`mx-auto mt-0.5 flex size-8 items-center justify-center rounded-full text-sm font-semibold ${
                day.isToday ? "bg-emerald-600 text-white" : ""
              }`}
            >
              {DAY_NUMBER.format(noon(day.date))}
            </p>
            <span className="sr-only">{formatDayLabel(day.date, today)}</span>
          </div>
        ))}

        {/* Шкала часу */}
        <div className="relative" style={{ height: (total / 60) * HOUR_HEIGHT }}>
          {hours.map((m) => (
            <span
              key={m}
              className="absolute right-2 -translate-y-1/2 text-[11px] text-zinc-400 tabular-nums first:translate-y-0"
              style={{ top: `${top(m)}%` }}
            >
              {toTime(m)}
            </span>
          ))}
        </div>

        {days.map((day) => (
          <div
            key={day.date}
            // Неробочий час — заштрихований фон; робочі проміжки поверх нього світлі
            className="relative border-l border-zinc-200 bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgb(228_228_231/0.6)_6px_7px)] dark:border-zinc-800 dark:bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgb(39_39_42/0.8)_6px_7px)]"
          >
            {/* Лінії годин */}
            {hours.slice(1).map((m) => (
              <div
                key={m}
                className="absolute inset-x-0 border-t border-zinc-100 dark:border-zinc-800/70"
                style={{ top: `${top(m)}%` }}
              />
            ))}

            {day.work.map((w) => (
              <div
                key={w.start}
                className="absolute inset-x-0 bg-white dark:bg-zinc-950"
                style={{ top: `${top(w.start)}%`, height: `${height(w.start, w.end)}%` }}
              />
            ))}

            {/* Перерви між робочими проміжками */}
            {day.work.slice(1).map((w, i) => {
              const prev = day.work[i];
              if (w.start <= prev.end) return null;
              return (
                <div
                  key={`break-${w.start}`}
                  className="absolute inset-x-1 flex items-center justify-center text-[11px] text-zinc-400"
                  style={{ top: `${top(prev.end)}%`, height: `${height(prev.end, w.start)}%` }}
                >
                  перерва
                </div>
              );
            })}

            {day.dayOff && (
              <div className="absolute inset-x-1 top-2 rounded-md bg-zinc-100 px-2 py-1 text-center text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                {day.dayOff.note || "Вихідний"}
              </div>
            )}

            {day.free.map((f) => (
              <div
                key={`free-${f.start}`}
                className="absolute inset-x-1 rounded-md border border-dashed border-emerald-400/70 px-1.5 py-1 text-[11px] text-emerald-700 dark:border-emerald-700 dark:text-emerald-400"
                style={{ top: `${top(f.start)}%`, height: `${height(f.start, f.end)}%` }}
              >
                вільно
              </div>
            ))}

            {day.bookings.map((b) => {
              const className = `absolute inset-x-1 overflow-hidden rounded-md px-1.5 py-1 text-[11px] leading-tight text-white ${
                day.isPast ? "bg-emerald-600/50" : "bg-emerald-600"
              }`;
              const style = { top: `${top(b.start)}%`, height: `${height(b.start, b.end)}%` };
              const content = (
                <>
                  <span className="block truncate font-semibold">{b.clientName}</span>
                  <span className="opacity-90 tabular-nums">
                    {toTime(b.start)}–{toTime(b.end)}
                  </span>
                </>
              );
              return slug ? (
                <Link
                  key={b.id}
                  href={`/dashboard/${slug}/clients/${b.clientId}`}
                  className={`${className} transition hover:ring-2 hover:ring-emerald-300 focus-visible:outline-2 focus-visible:outline-emerald-600`}
                  style={style}
                >
                  {content}
                </Link>
              ) : (
                <div key={b.id} className={className} style={style}>
                  {content}
                </div>
              );
            })}

            {/* Лінія "зараз" */}
            {day.isToday && nowMinutes > range.start && nowMinutes < range.end && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-red-500"
                style={{ top: `${top(nowMinutes)}%` }}
              >
                <span className="absolute -top-[5px] -left-[5px] size-2 rounded-full bg-red-500" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
