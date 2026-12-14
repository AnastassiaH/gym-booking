// Хто кого може блокувати й кому видавати права адміна.
// Чиста логіка (тести поруч); серверні дії перевіряють її перед кожною зміною.
import { adminLevel } from "./session-utils";

type Person = { id: string; role: string; adminRole?: string | null };
type Target = Person & { email: string };

// .invalid — офлайн-клієнти й демо: увійти вони не можуть, блокувати й робити адмінами немає сенсу
const isTechnical = (email: string) => email.toLowerCase().endsWith(".invalid");

// Блокування: адміни блокують звичайних користувачів; інших адмінів — лише супер-адмін;
// супер-адміна й себе — ніхто
export function canBan(actor: Person, target: Target) {
  const actorLevel = adminLevel(actor);
  const targetLevel = adminLevel(target);
  if (!actorLevel || actor.id === target.id) return false;
  if (targetLevel === "super_admin" || isTechnical(target.email)) return false;
  if (targetLevel === "admin") return actorLevel === "super_admin";
  return true;
}

// Права адміна видає й забирає лише супер-адмін — будь-якому клієнту чи тренеру.
// Роль (клієнт/тренер) при цьому не змінюється.
export function canSetAdmin(actor: Person, target: Target, grant: boolean) {
  if (adminLevel(actor) !== "super_admin" || actor.id === target.id) return false;
  if (isTechnical(target.email)) return false;
  const targetLevel = adminLevel(target);
  return grant ? targetLevel === null : targetLevel === "admin";
}
