import Link from "next/link";
import { Suspense } from "react";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { TrainerSchedule } from "@/components/TrainerSchedule";
import { WeekSchedule } from "@/components/WeekSchedule";
import { getSiteUrl } from "@/lib/site-url";
import { addDays, formatDayLabel, todayInTimezone } from "@/lib/time";
import {
  getPendingPayments,
  getTrainerSchedule,
  getTrainerWeek,
  requireTrainerAccess,
  type TrainerBooking,
} from "@/lib/trainer-dashboard";
import { minutesInTimezone, weekStartOf } from "@/lib/week";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

// "14–20 грудня" або "28 грудня – 3 січня"
function formatWeekLabel(weekStart: string) {
  const end = addDays(weekStart, 6);
  const fmt = (d: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("uk-UA", { ...opts, timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
  return weekStart.slice(5, 7) === end.slice(5, 7)
    ? `${fmt(weekStart, { day: "numeric" })}–${fmt(end, { day: "numeric", month: "long" })}`
    : `${fmt(weekStart, { day: "numeric", month: "long" })} – ${fmt(end, { day: "numeric", month: "long" })}`;
}

const WEEKDAY_SHORT = new Intl.DateTimeFormat("uk-UA", { weekday: "short", timeZone: "UTC" });

const navLink =
  "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm transition hover:border-emerald-500 dark:border-zinc-700";

function ViewToggle({ base, view }: { base: string; view: "week" | "list" }) {
  const item = (active: boolean) =>
    `rounded-md px-3 py-1 text-sm transition ${
      active ? "bg-white font-medium shadow-sm dark:bg-zinc-700" : "text-zinc-500 hover:text-emerald-600"
    }`;
  return (
    <nav aria-label="Вигляд розкладу" className="inline-flex rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
      <Link href={base} aria-current={view === "week" ? "page" : undefined} className={item(view === "week")}>
        Тиждень
      </Link>
      <Link href={`${base}?view=list`} aria-current={view === "list" ? "page" : undefined} className={item(view === "list")}>
        Список
      </Link>
    </nav>
  );
}

function ScheduleList({ bookings, timezone, slug }: { bookings: TrainerBooking[]; timezone: string; slug: string }) {
  return bookings.length === 0 ? (
    <p className="text-zinc-500">Запланованих тренувань поки немає.</p>
  ) : (
    <TrainerSchedule bookings={bookings} timezone={timezone} slug={slug} />
  );
}

// Вкладка «Розклад»: майбутні тренування по днях
async function Schedule({ params, searchParams }: PageProps<"/dashboard/[slug]">) {
  const [{ slug }, { moved, view: viewParam, week, day }] = await Promise.all([params, searchParams]);
  const { trainer, isOwner } = await requireTrainerAccess(slug);
  const view = viewParam === "list" ? "list" : "week";
  const today = todayInTimezone(trainer.timezone);
  // Будь-яку дату з адреси зводимо до понеділка її тижня
  const weekStart = weekStartOf(typeof week === "string" && DATE.test(week) ? week : today);
  const currentWeek = weekStartOf(today);

  const [bookings, days, siteUrl, pendingPayments] = await Promise.all([
    view === "list" ? getTrainerSchedule(trainer.id) : Promise.resolve([]),
    view === "week" ? getTrainerWeek(trainer, weekStart) : Promise.resolve([]),
    getSiteUrl(),
    getPendingPayments(trainer.id),
  ]);
  const base = `/dashboard/${trainer.slug}`;
  const nowMinutes = minutesInTimezone(new Date(), trainer.timezone);
  // День для мобільного вигляду: з адреси, інакше сьогодні (якщо він у цьому тижні), інакше понеділок
  const selectedDay =
    days.find((d) => d.date === day) ?? days.find((d) => d.isToday) ?? days[0];
  const hasWorkingHours = days.some((d) => d.work.length > 0 || d.dayOff);
  const publicUrl = `${siteUrl}/t/${trainer.slug}`;

  return (
    <>
      {moved && (
        <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          Тренування перенесено ✅ Клієнт отримає лист.
        </p>
      )}
      {pendingPayments.length > 0 && (
        <div role="status" className="mb-4 rounded-xl border border-sky-500/40 bg-sky-50 px-4 py-3 text-sm text-sky-900 dark:bg-sky-950 dark:text-sky-100">
          <p className="font-medium">Клієнти повідомили про оплату — перевірте й підтвердіть:</p>
          <ul className="mt-1 space-y-0.5">
            {pendingPayments.map((p) => (
              <li key={p.packageId}>
                <Link href={`/dashboard/${trainer.slug}/clients/${p.clientId}/packages`} className="underline">
                  {p.clientName}
                </Link>{" "}
                — пакет на {p.totalSessions} тренувань{p.priceUah !== null && `, ${p.priceUah} грн`}
              </li>
            ))}
          </ul>
        </div>
      )}
      {isOwner && (
        <div className="mb-8 rounded-xl border border-emerald-500/40 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
          <p>Посилання для ваших клієнтів:</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-1">
            <Link href={`/t/${trainer.slug}`} className="font-semibold break-all underline">
              {publicUrl}
            </Link>
            <CopyLinkButton url={publicUrl} />
          </div>
          <p className="text-xs opacity-70">Надішліть його клієнтам, щоб вони могли записатися.</p>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ViewToggle base={base} view={view} />
        {view === "week" && (
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`${base}?week=${addDays(weekStart, -7)}`} className={navLink} aria-label="Попередній тиждень">
              ←
            </Link>
            <p className="min-w-36 text-center text-sm font-medium">{formatWeekLabel(weekStart)}</p>
            <Link href={`${base}?week=${addDays(weekStart, 7)}`} className={navLink} aria-label="Наступний тиждень">
              →
            </Link>
            {weekStart !== currentWeek && (
              <Link href={base} className={navLink}>
                Цей тиждень
              </Link>
            )}
          </div>
        )}
      </div>

      {view === "list" ? (
        <ScheduleList bookings={bookings} timezone={trainer.timezone} slug={trainer.slug} />
      ) : (
        <>
          {!hasWorkingHours && (
            <p className="mb-3 text-sm text-zinc-500">
              Робочі години не задані —{" "}
              <Link href={`${base}/settings`} className="text-emerald-600 underline">
                налаштуйте графік
              </Link>
              , щоб клієнти бачили вільний час.
            </p>
          )}
          {/* Десктоп: увесь тиждень */}
          <div className="hidden sm:block">
            <WeekSchedule days={days} slug={trainer.slug} today={today} nowMinutes={nowMinutes} />
          </div>

          {/* Телефон: стрічка днів і один вибраний день на всю ширину */}
          {selectedDay && (
            <div className="sm:hidden">
              <nav aria-label="Дні тижня" className="mb-3 grid grid-cols-7 gap-1">
                {days.map((d) => {
                  const active = d.date === selectedDay.date;
                  const booked = d.bookings.length;
                  return (
                    <Link
                      key={d.date}
                      href={`${base}?week=${weekStart}&day=${d.date}`}
                      aria-current={active ? "date" : undefined}
                      aria-label={`${formatDayLabel(d.date, today)}, тренувань: ${booked}`}
                      scroll={false}
                      className={`flex flex-col items-center rounded-lg py-1.5 text-xs transition ${
                        active
                          ? "bg-emerald-600 text-white"
                          : d.isToday
                            ? "text-emerald-700 ring-1 ring-emerald-500 dark:text-emerald-400"
                            : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      }`}
                    >
                      <span>{WEEKDAY_SHORT.format(new Date(`${d.date}T12:00:00Z`))}</span>
                      <span className="text-sm font-semibold">{Number(d.date.slice(8))}</span>
                      {/* Крапка — у цей день є тренування */}
                      <span aria-hidden="true" className={`mt-0.5 size-1 rounded-full ${booked ? (active ? "bg-white" : "bg-emerald-500") : "bg-transparent"}`} />
                    </Link>
                  );
                })}
              </nav>
              <WeekSchedule days={[selectedDay]} slug={trainer.slug} today={today} nowMinutes={nowMinutes} />
            </div>
          )}
        </>
      )}
    </>
  );
}

export default function SchedulePage(props: PageProps<"/dashboard/[slug]">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження розкладу…</p>}>
      <Schedule params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
