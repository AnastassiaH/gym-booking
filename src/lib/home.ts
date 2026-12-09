// Куди вести користувача після входу: кожна роль одразу потрапляє у свій робочий простір
import { getTrainerSlugByUserId } from "./data";
import { isAdmin } from "./session";

export async function getHomePath(user: { id: string; role: string }) {
  if (user.role === "client") return "/my";
  if (user.role === "trainer") {
    const slug = await getTrainerSlugByUserId(user.id);
    return slug ? `/dashboard/${slug}` : "/onboarding";
  }
  if (isAdmin(user.role)) return null; // адміни поки лишаються на головній зі списком тренерів
  return null;
}
