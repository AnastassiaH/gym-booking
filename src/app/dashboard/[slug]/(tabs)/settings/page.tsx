import { Suspense } from "react";
import { DeleteTimeOffButton } from "@/components/settings/DeleteTimeOffButton";
import { ScheduleForm } from "@/components/settings/ScheduleForm";
import { TimeOffForm } from "@/components/settings/TimeOffForm";
import { formatDate, todayInTimezone } from "@/lib/time";
import { getTrainerSettings, requireTrainerAccess } from "@/lib/trainer-dashboard";

// Вкладка «Налаштування»: тренування, тижневий графік, вихідні й відпустки
async function Settings({ params }: { params: PageProps<"/dashboard/[slug]/settings">["params"] }) {
  const { slug } = await params;
  const { trainer } = await requireTrainerAccess(slug);
  const { intervals, timeOff } = await getTrainerSettings(trainer);

  return (
    <div className="space-y-10">
      <section>
        <h2 className="mb-4 text-xl font-semibold">Тренування і графік</h2>
        <ScheduleForm
          slug={trainer.slug}
          specialization={trainer.specialization}
          slotDurationMinutes={trainer.slotDurationMinutes}
          slotStepMinutes={trainer.slotStepMinutes}
          isPublic={trainer.isPublic}
          intervals={intervals}
        />
      </section>

      <section>
        <h2 className="mb-1 text-xl font-semibold">Вихідні й відпустки</h2>
        <p className="mb-4 text-sm text-zinc-500">У ці дні клієнти не зможуть записатися.</p>

        {timeOff.length > 0 && (
          <ul className="mb-6 divide-y divide-zinc-200 rounded-2xl border border-zinc-300 px-4 dark:divide-zinc-800 dark:border-zinc-700">
            {timeOff.map((period) => {
              const label =
                period.startDate === period.endDate
                  ? formatDate(period.startDate)
                  : `${formatDate(period.startDate)} – ${formatDate(period.endDate)}`;
              return (
                <li key={period.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                  <span className="font-medium">{label}</span>
                  {period.note && <span className="text-sm text-zinc-500">{period.note}</span>}
                  {period.bookingsCount > 0 && (
                    <span className="text-sm text-amber-600">⚠️ записів у ці дні: {period.bookingsCount}</span>
                  )}
                  <span className="ml-auto">
                    <DeleteTimeOffButton slug={trainer.slug} id={period.id} label={label} />
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <TimeOffForm slug={trainer.slug} today={todayInTimezone(trainer.timezone)} />
      </section>
    </div>
  );
}

export default function SettingsPage(props: PageProps<"/dashboard/[slug]/settings">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження налаштувань…</p>}>
      <Settings params={props.params} />
    </Suspense>
  );
}
