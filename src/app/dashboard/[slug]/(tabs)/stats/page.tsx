import { Suspense } from "react";
import { ColumnChart } from "@/components/stats/ColumnChart";
import { StatTile } from "@/components/stats/StatTile";
import { WEEKDAYS } from "@/lib/schedule";
import { formatMonthShort } from "@/lib/stats";
import { getTrainerStats, requireTrainerAccess } from "@/lib/trainer-dashboard";

// Українська форма слова для підказок: 1 тренування, 2 тренування, 5 тренувань
const sessions = (n: number) => {
  const mod10 = n % 10;
  const mod100 = n % 100;
  return mod10 === 1 && mod100 !== 11 ? "тренування" : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? "тренування" : "тренувань";
};

// Вкладка «Статистика»
async function Stats({ params }: { params: PageProps<"/dashboard/[slug]/stats">["params"] }) {
  const { slug } = await params;
  const { trainer } = await requireTrainerAccess(slug);
  const stats = await getTrainerStats(trainer);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile
          label="Тренувань цього місяця"
          value={stats.thisMonth}
          delta={{ value: stats.thisMonth - stats.lastMonth, period: "до минулого місяця" }}
        />
        <StatTile label="Заплановано" value={stats.upcoming} />
        <StatTile label="Активні клієнти" value={stats.activeClients} hint="за останні 30 днів" />
        <StatTile label="Скасування" value={`${stats.cancelRate}%`} hint="за останні 90 днів" />
      </div>

      <ColumnChart
        title="Відбуті тренування по місяцях"
        description="Останні 6 місяців; скасовані не враховуються"
        valueLabel="Тренувань"
        columns={stats.byMonth.map((m) => ({
          label: formatMonthShort(m.month),
          value: m.attended,
          tooltip: `${formatMonthShort(m.month)}: ${m.attended} ${sessions(m.attended)}, скасовано ${m.cancelled}`,
        }))}
      />

      <ColumnChart
        title="Завантаженість по днях тижня"
        description="Відбуті тренування за останні 90 днів"
        valueLabel="Тренувань"
        columns={stats.byWeekday.map((d) => {
          const weekday = WEEKDAYS.find((w) => w.day === d.weekday)!;
          return { label: weekday.short, value: d.count, tooltip: `${weekday.label}: ${d.count} ${sessions(d.count)}` };
        })}
      />
    </div>
  );
}

export default function StatsPage(props: PageProps<"/dashboard/[slug]/stats">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Рахуємо статистику…</p>}>
      <Stats params={props.params} />
    </Suspense>
  );
}
