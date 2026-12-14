// Приклад розкладу для головної: той самий календар, що в кабінеті тренера, з демо-даними.
// Дати фіксовані — сторінка статична й однакова для всіх.
import { buildWeek } from "@/lib/week";
import { WeekSchedule } from "../WeekSchedule";

const TZ = "Europe/Kyiv";
const WEEK_START = "2026-12-14";
const TODAY = "2026-12-15";
const NOW = 11 * 60 + 20;

// Демо-записи: "YYYY-MM-DD HH:MM" за Києвом (UTC+2 у грудні), тривалість у хвилинах
const DEMO: [string, string, number][] = [
  ["Олена", "2026-12-14 09:00", 60],
  ["Марко", "2026-12-14 11:00", 60],
  ["Софія", "2026-12-14 15:00", 60],
  ["Андрій", "2026-12-15 10:00", 60],
  ["Тарас", "2026-12-15 14:00", 90],
  ["Ігор", "2026-12-16 09:00", 90],
  ["Олена", "2026-12-17 12:00", 60],
  ["Марта", "2026-12-18 10:00", 60],
  ["Андрій", "2026-12-18 15:00", 60],
];

const bookings = DEMO.map(([name, at, minutes], i) => {
  const startsAt = new Date(`${at.replace(" ", "T")}:00+02:00`);
  return {
    id: `demo-${i}`,
    clientId: `demo-${i}`,
    clientName: name,
    startsAt,
    endsAt: new Date(startsAt.getTime() + minutes * 60_000),
  };
});

const workingHours = [1, 2, 3, 4, 5].flatMap((weekday) => [
  { weekday, startTime: "09:00", endTime: "13:00" },
  { weekday, startTime: "14:00", endTime: "17:00" },
]);

const days = buildWeek({
  weekStart: WEEK_START,
  today: TODAY,
  nowMinutes: NOW,
  minFreeMinutes: 60,
  workingHours,
  timeOff: [],
  bookings,
  timeZone: TZ,
}).slice(0, 5); // на головній — лише робочі дні

export function WeekPreview() {
  return (
    <figure className="rounded-2xl bg-white p-3 shadow-[0_24px_60px_-30px_rgba(5,150,105,0.45)] sm:p-4 dark:bg-zinc-950">
      <div aria-hidden="true">
        <WeekSchedule days={days} today={TODAY} nowMinutes={NOW} />
      </div>
      <figcaption className="sr-only">
        Приклад тижневого розкладу тренера: записані клієнти, вільний час і обідня перерва.
      </figcaption>
    </figure>
  );
}
