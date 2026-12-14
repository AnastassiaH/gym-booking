import { redirect } from "next/navigation";
import { Suspense } from "react";
import { GuestLanding } from "@/components/home/GuestLanding";
import { getHomePath } from "@/lib/home";
import { getSession } from "@/lib/session";

async function HomeContent() {
  const session = await getSession();

  // Гість: лендинг з прикладом розкладу
  if (!session) return <GuestLanding />;

  // Хто увійшов — одразу у свій робочий простір: клієнт, тренер чи адмін-панель
  const homePath = await getHomePath(session.user);
  redirect(homePath ?? "/profile");
}

export default function Home() {
  return (
    <main className="flex-1">
      <Suspense fallback={<p className="mx-auto max-w-3xl px-6 py-12 text-zinc-500">Завантаження…</p>}>
        <HomeContent />
      </Suspense>
    </main>
  );
}
