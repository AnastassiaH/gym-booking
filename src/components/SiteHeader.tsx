import Link from "next/link";
import { getTrainerSlugByUserId } from "@/lib/data";
import { getSession, isAdmin } from "@/lib/session";
import { NavLink } from "./NavLink";
import { SignOutButton } from "./SignOutButton";

function Logo() {
  return (
    <Link href="/" className="text-lg font-bold">
      Gym <span className="text-emerald-600">Booking</span>
    </Link>
  );
}

// Шапка без даних користувача — показується, поки завантажується сесія
export function SiteHeaderFallback() {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center px-6">
        <Logo />
      </div>
    </header>
  );
}

// Шапка сайту: навігація залежить від того, хто увійшов
export async function SiteHeader() {
  const session = await getSession();
  const user = session?.user;
  const trainerSlug = user?.role === "trainer" ? await getTrainerSlugByUserId(user.id) : null;

  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex min-h-14 w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-2">
        <Logo />

        <nav aria-label="Головна навігація" className="flex flex-wrap items-center gap-1">
          {!user && (
            <>
              <NavLink href="/login">Увійти</NavLink>
              <NavLink href="/register">Реєстрація</NavLink>
            </>
          )}

          {user && (
            <>
              {/* Головна — лише для адмінів; решта після входу одразу потрапляє у свій кабінет */}
              {isAdmin(user.role) && <NavLink href="/">Головна</NavLink>}
              {user.role === "client" && (
                <>
                  <NavLink href="/my">Мої тренування</NavLink>
                  <NavLink href="/trainers">Мої тренери</NavLink>
                </>
              )}
              {trainerSlug && (
                <>
                  <NavLink href={`/dashboard/${trainerSlug}`}>Мій кабінет</NavLink>
                  <NavLink href={`/t/${trainerSlug}`}>Моя сторінка запису</NavLink>
                </>
              )}
              {user.role === "trainer" && !trainerSlug && <NavLink href="/onboarding">Заповнити профіль</NavLink>}
              {/* Блок користувача відділений рискою: хто увійшов (аватар з ініціалом) і кнопка виходу */}
              <div className="ml-2 flex items-center gap-3 border-l border-zinc-200 pl-4 dark:border-zinc-800">
                <span className="flex items-center gap-2 text-sm" title={user.email}>
                  <span
                    aria-hidden="true"
                    className="flex size-7 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white"
                  >
                    {user.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden font-medium sm:inline">{user.name}</span>
                </span>
                <SignOutButton />
              </div>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
