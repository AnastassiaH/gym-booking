// Куди вести користувача після входу: кожна роль одразу потрапляє у свій робочий простір
import { getTrainerSlugByUserId } from "./data";
import { isAdmin } from "./session";

export async function getHomePath(user: { id: string; role: string; adminRole?: string | null }) {
  if (user.role === "client") return "/my";
  if (user.role === "trainer") {
    const slug = await getTrainerSlugByUserId(user.id);
    return slug ? `/dashboard/${slug}` : "/onboarding";
  }
  // Адмін без "звичайної" ролі (старий формат) — одразу в панель
  if (isAdmin(user)) return "/admin";
  return null;
}
