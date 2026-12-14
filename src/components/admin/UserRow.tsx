import Link from "next/link";
import type { AdminUser } from "@/lib/admin";
import { canBan, canSetAdmin } from "@/lib/admin-permissions";
import { ROLE_LABELS } from "@/lib/roles";
import { adminLevel } from "@/lib/session-utils";
import { Avatar } from "../Avatar";
import { AdminRightsButton } from "./AdminRightsButton";
import { BanButton } from "./BanButton";

const DATE = new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Kyiv" });
const badge = "rounded-full px-2 py-0.5 text-xs font-normal";

type Actor = { id: string; role: string; adminRole?: string | null };

// Рядок користувача. Кнопки показуємо лише тим, кому дія дозволена,
// але сервер однаково перевіряє права ще раз (UI — не захист).
export function UserRow({ user, actor }: { user: AdminUser; actor: Actor }) {
  const level = adminLevel(user);
  const grant = level === null;

  return (
    // Сітка: на телефоні кнопки переносяться під ім'я, на ширшому — праворуч в один ряд
    <li className="grid grid-cols-[2.5rem_1fr] items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[2.5rem_1fr_auto]">
      <Avatar name={user.name} image={user.image} size={40} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          {/* Ім'я — посилання на картку користувача (саме ім'я, а не вся картка: у картці є кнопки) */}
          <Link href={`/admin/users/${user.id}`} className="text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400">
            {user.name}
          </Link>
          {user.trainerSlug && (
            <Link href={`/dashboard/${user.trainerSlug}`} className="text-xs font-normal text-zinc-500 underline-offset-4 hover:text-emerald-600 hover:underline">
              кабінет тренера
            </Link>
          )}
          <span className={`${badge} bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300`}>{ROLE_LABELS[user.role]}</span>
          {level && (
            <span className={`${badge} bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200`}>
              {ROLE_LABELS[level]}
            </span>
          )}
          {user.banned && <span className={`${badge} bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300`}>заблоковано</span>}
          {user.id === actor.id && <span className="text-xs font-normal text-zinc-500">це ви</span>}
        </p>
        <p className="truncate text-sm text-zinc-500">
          {user.email}, з {DATE.format(user.createdAt)}
        </p>
        {user.banned && user.banReason && <p className="text-sm text-red-700 dark:text-red-300">Причина: {user.banReason}</p>}
      </div>
      <div className="col-start-2 flex flex-wrap items-center gap-2 empty:hidden sm:col-start-auto">
        {canSetAdmin(actor, user, grant) && <AdminRightsButton userId={user.id} name={user.name} grant={grant} />}
        {canBan(actor, user) && <BanButton userId={user.id} name={user.name} banned={user.banned} />}
      </div>
    </li>
  );
}
