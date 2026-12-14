// Чисті допоміжні функції про користувача (без next/headers — можна імпортувати будь-де й тестувати)
import type { AdminRole } from "@/db/schema";

// Рівень прав адміна: "admin", "super_admin" або null
export function adminLevel(user: { adminRole?: string | null }): AdminRole | null {
  return user.adminRole === "admin" || user.adminRole === "super_admin" ? user.adminRole : null;
}

export const isAdmin = (user: { adminRole?: string | null }) => adminLevel(user) !== null;
