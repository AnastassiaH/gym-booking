import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { UserRole } from "@/db/schema";
import { auth } from "./auth";
import { isAdmin } from "./session-utils";

export { adminLevel, isAdmin } from "./session-utils";

// Поточна сесія або null. headers() — це runtime API, тому компоненти,
// які викликають цю функцію, мають бути всередині <Suspense>.
export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

// Для сторінок, куди можна лише після входу: інакше — на сторінку входу
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

// Для сторінок, доступних лише певним ролям: інших повертаємо на головну
export async function requireRole(...roles: UserRole[]) {
  const session = await requireSession();
  if (!roles.includes(session.user.role as UserRole)) redirect("/");
  return session;
}

// Для адмін-панелі: інших повертаємо на головну
export async function requireAdmin() {
  const session = await requireSession();
  if (!isAdmin(session.user)) redirect("/");
  return session;
}
