import { Suspense } from "react";
import { AvatarUploader } from "@/components/AvatarUploader";
import { BackLink } from "@/components/BackLink";
import { ProfileForm } from "@/components/ProfileForm";
import { ROLE_LABELS } from "@/lib/roles";
import { requireSession } from "@/lib/session";

// Профіль: фото, ім'я, телефон. Доступний будь-кому, хто увійшов.
async function Profile() {
  const { user } = await requireSession();

  return (
    <div className="space-y-6">
      <Card title="Фото">
        <AvatarUploader name={user.name} image={user.image ?? null} />
      </Card>

      <Card title="Особисті дані">
        <ProfileForm name={user.name} phone={user.phone ?? null} />
      </Card>

      <Card title="Акаунт">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-zinc-500">Email</dt>
          <dd>{user.email}</dd>
          <dt className="text-zinc-500">Роль</dt>
          <dd>{ROLE_LABELS[user.role] ?? user.role}</dd>
        </dl>
      </Card>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-300 p-5 dark:border-zinc-700">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function ProfilePage() {
  return (
    <>
      <BackLink>Назад</BackLink>
      <main className="mx-auto w-full max-w-xl px-6 pt-6 pb-12">
        <h1 className="mb-8 text-3xl font-bold">Профіль</h1>
        <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
          <Profile />
        </Suspense>
      </main>
    </>
  );
}
