// Куди вести користувача після входу: кожна роль одразу потрапляє у свій робочий простір
import { getTrainerSlugByUserId } from "./data";

export async function getHomePath(user: { id: string; role: string }) {
  if (user.role === "client") return "/my";
  if (user.role === "trainer") {
    const slug = await getTrainerSlugByUserId(user.id);
    return slug ? `/dashboard/${slug}` : "/onboarding";
  }
  return null;
}
