import { Suspense } from "react";
import { Avatar } from "@/components/Avatar";
import { BackLink } from "@/components/BackLink";
import { TabNav } from "@/components/TabNav";
import { requireTrainerClient } from "@/lib/trainer-dashboard";

type Params = LayoutProps<"/dashboard/[slug]/clients/[clientId]">["params"];

// Шапка сторінки клієнта (ім'я, контакти) і вкладки. Кожна вкладка теж перевіряє доступ.
async function ClientHeader({ params }: { params: Params }) {
  const { slug, clientId } = await params;
  const { client } = await requireTrainerClient(slug, clientId);
  const base = `/dashboard/${slug}/clients/${clientId}`;

  return (
    <>
      <header className="mb-6 flex items-start gap-4">
        <Avatar name={client.name} image={client.image} size={72} />
        <div>
          <h1 className="flex flex-wrap items-center gap-3 font-display font-display text-2xl font-bold tracking-tight tracking-tight sm:text-3xl">
            {client.name}
            {client.isOffline && (
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-normal text-zinc-500 dark:bg-zinc-800">
                без акаунта
              </span>
            )}
          </h1>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {client.phone && (
              <a href={`tel:${client.phone}`} className="text-emerald-600 hover:underline">
                {client.phone}
              </a>
            )}
            {/* Технічні адреси (.invalid — офлайн-клієнти й демо) не показуємо */}
            {!client.email.endsWith(".invalid") && (
              <a href={`mailto:${client.email}`} className="text-emerald-600 hover:underline">
                {client.email}
              </a>
            )}
          </p>
        </div>
      </header>
      <TabNav
        label="Розділи клієнта"
        tabs={[
          { href: base, label: "Огляд" },
          { href: `${base}/packages`, label: client.paymentPending ? "Пакети •" : "Пакети" },
          { href: `${base}/history`, label: "Історія" },
        ]}
      />
    </>
  );
}

// Посилання "назад" залежить від slug, тому теж читає params (у Suspense)
async function Back({ params }: { params: Params }) {
  const { slug } = await params;
  return <BackLink href={`/dashboard/${slug}/clients`}>Клієнти</BackLink>;
}

export default function ClientLayout({ children, params }: LayoutProps<"/dashboard/[slug]/clients/[clientId]">) {
  return (
    <>
      <Suspense fallback={<div className="h-14" />}>
        <Back params={params} />
      </Suspense>
      <main className="mx-auto w-full max-w-3xl px-6 pt-6 pb-12">
        <Suspense fallback={<div className="mb-6 h-32" />}>
          <ClientHeader params={params} />
        </Suspense>
        {children}
      </main>
    </>
  );
}
