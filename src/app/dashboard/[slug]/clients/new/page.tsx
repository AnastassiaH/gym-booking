import { Suspense } from "react";
import { AddClientForm } from "@/components/AddClientForm";
import { BackLink } from "@/components/BackLink";
import { requireTrainerAccess } from "@/lib/trainer-dashboard";

type Params = PageProps<"/dashboard/[slug]/clients/new">["params"];

// Додати клієнта без акаунта (наприклад, того, хто записується через Telegram)
async function NewClient({ params }: { params: Params }) {
  const { slug } = await params;
  const { trainer } = await requireTrainerAccess(slug);
  return <AddClientForm slug={trainer.slug} />;
}

async function Back({ params }: { params: Params }) {
  const { slug } = await params;
  return <BackLink href={`/dashboard/${slug}/clients`}>Клієнти</BackLink>;
}

export default function NewClientPage(props: PageProps<"/dashboard/[slug]/clients/new">) {
  return (
    <>
      <Suspense fallback={<div className="h-14" />}>
        <Back params={props.params} />
      </Suspense>
      <main className="mx-auto w-full max-w-xl px-6 pt-6 pb-12">
        <h1 className="font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">Новий клієнт</h1>
        <p className="mt-2 mb-8 text-zinc-500">
          Для клієнтів, які не користуються сайтом. Ви записуватимете їх самі, а статистика рахуватиметься як для всіх.
        </p>
        <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
          <NewClient params={props.params} />
        </Suspense>
      </main>
    </>
  );
}
