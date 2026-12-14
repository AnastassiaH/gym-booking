import Link from "next/link";
import { getTrainerSlugByUserId } from "@/lib/data";
import { isDemoEmail } from "@/lib/demo";
import { getSession, isAdmin } from "@/lib/session";
import { Avatar } from "./Avatar";
import { MobileMenu } from "./MobileMenu";
import { NavLink } from "./NavLink";
import { SignOutButton } from "./SignOutButton";

function Logo() {
  return (
    <Link href="/" className="font-display text-base font-bold tracking-tight">
      Gym <span className="text-emerald-600">Booking</span>
    </Link>
  );
}

// Аватар з іменем — веде в профіль (ім'я ховаємо на вузьких екранах)
function ProfileLink({ name, image }: { name: string; image?: string | null }) {
  return (
    <Link href="/profile" title="Профіль" className="flex items-center gap-2 rounded-lg py-1 text-sm transition hover:text-emerald-600">
      <Avatar name={name} image={image} />
      <span className="hidden font-medium lg:inline">{name}</span>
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

  // Посилання залежно від ролі — один список і для десктопу, і для мобільного меню
  const main: { href: string; label: string }[] = [];
  if (user?.role === "client") main.push({ href: "/my", label: "Мої тренування" }, { href: "/trainers", label: "Мої тренери" });
  if (trainerSlug) main.push({ href: `/dashboard/${trainerSlug}`, label: "Мій кабінет" }, { href: `/t/${trainerSlug}`, label: "Моя сторінка запису" });
  if (user?.role === "trainer" && !trainerSlug) main.push({ href: "/onboarding", label: "Анкета тренера" });
  const links = { main, admin: user && isAdmin(user) ? { href: "/admin", label: "Адмін-панель" } : null };

  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      {user && isDemoEmail(user.email) && (
        <p className="bg-amber-100 px-6 py-2 text-center text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          Ви в демо-кабінеті. Дані тестові й оновлюються кожні 30 хвилин, листи не надсилаються.
        </p>
      )}
      <div className="relative">
        <div className="mx-auto flex min-h-14 w-full max-w-6xl items-center justify-between gap-2 px-6 py-2">
          <Logo />

          {!user && (
            <nav aria-label="Головна навігація" className="flex items-center gap-1">
              <NavLink href="/login">Увійти</NavLink>
              <NavLink href="/register">Реєстрація</NavLink>
            </nav>
          )}

          {user && (
            <>
              {/* Десктоп: усе в один ряд */}
              <nav aria-label="Головна навігація" className="hidden items-center gap-1 md:flex">
                {links.main.map((l) => (
                  <NavLink key={l.href} href={l.href}>
                    {l.label}
                  </NavLink>
                ))}
                {/* Адмін — це додаткові права: поруч зі своїм кабінетом є перехід в адмін-панель */}
                {links.admin && (
                  <span className="ml-1 border-l border-zinc-200 pl-2 dark:border-zinc-800">
                    <NavLink href={links.admin.href}>{links.admin.label}</NavLink>
                  </span>
                )}
                {/* Блок користувача відділений рискою: аватар з іменем (веде в профіль) і кнопка виходу */}
                <div className="ml-2 flex items-center gap-3 border-l border-zinc-200 pl-4 dark:border-zinc-800">
                  <ProfileLink name={user.name} image={user.image} />
                  <SignOutButton />
                </div>
              </nav>

              {/* Телефон: аватар і кнопка «Меню», навігація — у панелі під шапкою */}
              <div className="flex items-center gap-3 md:hidden">
                <ProfileLink name={user.name} image={user.image} />
                <MobileMenu>
                  <nav aria-label="Головна навігація" className="flex flex-col gap-1">
                    {links.main.map((l) => (
                      <NavLink key={l.href} href={l.href} variant="menu">
                        {l.label}
                      </NavLink>
                    ))}
                    {links.admin && (
                      <div className="mt-1 border-t border-zinc-200 pt-2 dark:border-zinc-800">
                        <NavLink href={links.admin.href} variant="menu">
                          {links.admin.label}
                        </NavLink>
                      </div>
                    )}
                    <div className="mt-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
                      <SignOutButton />
                    </div>
                  </nav>
                </MobileMenu>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
