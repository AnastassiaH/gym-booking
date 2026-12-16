import { Suspense } from "react";
import { AccountSecurity } from "@/components/AccountSecurity";
import { AvatarUploader } from "@/components/AvatarUploader";
import { BackLink } from "@/components/BackLink";
import { ProfileForm } from "@/components/ProfileForm";
import { TelegramConnect } from "@/components/TelegramConnect";
import { getTelegramChatId, hasPasswordAccount } from "@/lib/data";
import { isDemoEmail } from "@/lib/demo";
import { isTelegramConfigured } from "@/lib/telegram";
import { ROLE_LABELS } from "@/lib/roles";
import { requireSession } from "@/lib/session";

// Профіль: фото, ім'я, телефон. Доступний будь-кому, хто увійшов.
async function Profile({ searchParams }: { searchParams: PageProps<"/profile">["searchParams"] }) {
  const { user } = await requireSession();
  const [hasPassword, telegramChatId, { verified }] = await Promise.all([
    hasPasswordAccount(user.id),
    getTelegramChatId(user.id),
    searchParams,
  ]);

  return (
    <div className="space-y-6">
      {verified && user.emailVerified && (
        <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          Email підтверджено ✅
        </p>
      )}

      <Card title="Фото">
        <AvatarUploader name={user.name} image={user.image ?? null} />
      </Card>

      <Card title="Особисті дані">
        <ProfileForm name={user.name} phone={user.phone ?? null} />
      </Card>

      <Card title="Сповіщення в Telegram">
        <TelegramConnect
          connected={Boolean(telegramChatId)}
          available={isTelegramConfigured() && !isDemoEmail(user.email)}
        />
      </Card>

      <Card title="Акаунт і безпека">
        <p className="mb-4 text-sm">
          <span className="text-zinc-500">Роль:</span> {ROLE_LABELS[user.role] ?? user.role}
        </p>
        <AccountSecurity email={user.email} emailVerified={user.emailVerified} hasPassword={hasPassword} />
      </Card>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function ProfilePage(props: PageProps<"/profile">) {
  return (
    <>
      <BackLink>Назад</BackLink>
      <main className="mx-auto w-full max-w-xl px-6 pt-6 pb-12">
        <h1 className="mb-8 font-display text-2xl font-bold tracking-tight sm:text-3xl">Профіль</h1>
        <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
          <Profile searchParams={props.searchParams} />
        </Suspense>
      </main>
    </>
  );
}
