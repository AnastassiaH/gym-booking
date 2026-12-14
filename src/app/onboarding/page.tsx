import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/BackLink";
import { TrainerOnboardingForm } from "@/components/TrainerOnboardingForm";
import { getTrainerSlugByUserId } from "@/lib/data";
import { requireSession } from "@/lib/session";

// Якщо профіль тренера вже є — одразу в кабінет
async function OnboardingGuard() {
  const session = await requireSession();
  const slug = await getTrainerSlugByUserId(session.user.id);
  if (slug) redirect(`/dashboard/${slug}`);
  return <TrainerOnboardingForm />;
}

export default function OnboardingPage() {
  return (
    <>
      <BackLink>Назад</BackLink>
      <main className="mx-auto w-full max-w-xl px-6 pt-6 pb-12">
        <h1 className="font-display text-2xl font-bold tracking-tight">Профіль тренера</h1>
        <p className="mt-2 mb-8 text-zinc-500">
          Розкажіть про свої тренування — після цього відкриється ваш кабінет.
        </p>
        <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
          <OnboardingGuard />
        </Suspense>
      </main>
    </>
  );
}
