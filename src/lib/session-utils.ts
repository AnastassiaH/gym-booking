// Чисті допоміжні функції про користувача (без next/headers — можна імпортувати будь-де й тестувати)
import type { AdminRole } from "@/db/schema";

// Рівень прав адміна: "admin", "super_admin" або null.
// Стара роль admin/super_admin у колонці role теж рахується — поки не запущено міграцію.
export function adminLevel(user: { role: string; adminRole?: string | null }): AdminRole | null {
  if (user.adminRole === "admin" || user.adminRole === "super_admin") return user.adminRole;
  if (user.role === "admin" || user.role === "super_admin") return user.role;
  return null;
}

export const isAdmin = (user: { role: string; adminRole?: string | null }) => adminLevel(user) !== null;
