import Link from "next/link";
import { getTrainerSlugByUserId } from "@/lib/data";
import { isDemoEmail } from "@/lib/demo";
import { getSession, isAdmin } from "@/lib/session";
import { Avatar } from "./Avatar";
import { NavLink } from "./NavLink";
import { SignOutButton } from "./SignOutButton";

function Logo() {
  return (
    <Link href="/" className="font-display text-base font-bold tracking-tight">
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
      {user && isDemoEmail(user.email) && (
        <p className="bg-amber-100 px-6 py-2 text-center text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          Ви в демо-кабінеті. Дані тестові й оновлюються кожні 30 хвилин, листи не надсилаються.
        </p>
      )}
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
              {user.role === "trainer" && !trainerSlug && <NavLink href="/onboarding">Анкета тренера</NavLink>}
              {/* Адмін — це додаткові права: поруч зі своїм кабінетом є перехід в адмін-панель */}
              {isAdmin(user) && (
                <span className="ml-1 border-l border-zinc-200 pl-2 dark:border-zinc-800">
                  <NavLink href="/admin">Адмін-панель</NavLink>
                </span>
              )}
              {/* Блок користувача відділений рискою: аватар з іменем (веде в профіль) і кнопка виходу */}
              <div className="ml-2 flex items-center gap-3 border-l border-zinc-200 pl-4 dark:border-zinc-800">
                <Link
                  href="/profile"
                  title="Профіль"
                  className="flex items-center gap-2 rounded-lg py-1 text-sm transition hover:text-emerald-600"
                >
                  <Avatar name={user.name} image={user.image} />
                  <span className="hidden font-medium sm:inline">{user.name}</span>
                </Link>
                <SignOutButton />
              </div>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
