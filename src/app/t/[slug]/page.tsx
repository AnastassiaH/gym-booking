import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/Avatar";
import { BackLink } from "@/components/BackLink";
import { SlotPicker } from "@/components/SlotPicker";
import { getTrainerPublicPage } from "@/lib/data";
import { formatDuration } from "@/lib/schedule";
import { getSession } from "@/lib/session";

// Публічна сторінка тренера: її бачить будь-хто за посиланням,
// а записатися можуть лише клієнти, які увійшли в акаунт
async function TrainerPublicPage({ params }: { params: PageProps<"/t/[slug]">["params"] }) {
  const { slug } = await params;
  const session = await getSession();
  const role = !session ? "guest" : session.user.role === "client" ? "client" : "other";

  // Клієнту показуємо слоти під його тривалість тренувань (тренер може задати індивідуальну)
  const data = await getTrainerPublicPage(slug, role === "client" ? session?.user.id : undefined);
  if (!data) notFound();
  const { trainer, days, durationMinutes, selfBookingAllowed } = data;
  // Клієнт, якому тренер вимкнув самозапис, бачить розклад, але записатися не може
  const viewer = role === "client" && !selfBookingAllowed ? "blocked" : role;

  return (
    <>
      <header className="mb-8 flex items-center gap-4">
        <Avatar name={trainer.name} image={trainer.image} size={72} />
        <div>
          <h1 className="font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">{trainer.name}</h1>
          <p className="mt-1 text-zinc-500">
            {trainer.specialization ? `${trainer.specialization} · ` : ""}тренування {formatDuration(durationMinutes)}
          </p>
        </div>
      </header>

      <h2 className="mb-4 text-xl font-semibold">Вільний час на найближчий тиждень</h2>
      <SlotPicker slug={trainer.slug} trainerName={trainer.name} days={days} viewer={viewer} />
    </>
  );
}

// "Назад" залежить від того, хто дивиться: клієнт — до своїх тренерів,
// тренер — у свій кабінет, гість — на головну
async function Back() {
  const session = await getSession();
  const role = session?.user.role;
  if (role === "client") return <BackLink href="/trainers">Мої тренери</BackLink>;
  if (role === "trainer") return <BackLink>Мій кабінет</BackLink>;
  return <BackLink />;
}

export default function Page(props: PageProps<"/t/[slug]">) {
  return (
    <>
      <Suspense fallback={<div className="h-14" />}>
        <Back />
      </Suspense>
      <main className="mx-auto w-full max-w-3xl px-6 pt-6 pb-12">
        <Suspense fallback={<p className="text-zinc-500">Завантаження розкладу…</p>}>
          <TrainerPublicPage params={props.params} />
        </Suspense>
      </main>
    </>
  );
}
