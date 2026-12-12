import Link from "next/link";
import { Suspense } from "react";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { TrainerSchedule } from "@/components/TrainerSchedule";
import { getSiteUrl } from "@/lib/site-url";
import { getTrainerSchedule, requireTrainerAccess } from "@/lib/trainer-dashboard";

// Вкладка «Розклад»: майбутні тренування по днях
async function Schedule({ params, searchParams }: PageProps<"/dashboard/[slug]">) {
  const [{ slug }, { moved }] = await Promise.all([params, searchParams]);
  const { trainer, isOwner } = await requireTrainerAccess(slug);
  const [bookings, siteUrl] = await Promise.all([getTrainerSchedule(trainer.id), getSiteUrl()]);
  const publicUrl = `${siteUrl}/t/${trainer.slug}`;

  return (
    <>
      {moved && (
        <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          Тренування перенесено ✅ Клієнт отримає лист.
        </p>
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

      {bookings.length === 0 ? (
        <p className="text-zinc-500">Запланованих тренувань поки немає.</p>
      ) : (
        <TrainerSchedule bookings={bookings} timezone={trainer.timezone} slug={trainer.slug} />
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
