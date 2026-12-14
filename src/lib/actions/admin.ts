"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { canBan, canSetAdmin } from "@/lib/admin-permissions";
import { getSession } from "@/lib/session";

export type AdminState = { status: "idle" | "success" | "error"; message: string };
const error = (message: string): AdminState => ({ status: "error", message });

// Хто діє і над ким. Права перевіряємо тут, на сервері, навіть якщо кнопки в інтерфейсі вже сховані
async function loadActorAndTarget(targetId: string) {
  const session = await getSession();
  if (!session) return null;
  const [target] = await db
    .select({ id: users.id, role: users.role, adminRole: users.adminRole, email: users.email, banned: users.banned })
    .from(users)
    .where(eq(users.id, targetId));
  if (!target) return null;
  return { actor: { id: session.user.id, role: session.user.role, adminRole: session.user.adminRole }, target };
}

const banSchema = z.object({
  userId: z.string().min(1),
  banned: z.enum(["true", "false"]).transform((v) => v === "true"),
  reason: z
    .string()
    .trim()
    .max(200, "Причина задовга")
    .transform((v) => v || null),
});

export async function setBanned(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const parsed = banSchema.safeParse({
    userId: formData.get("userId"),
    banned: formData.get("banned"),
    reason: formData.get("reason") ?? "",
  });
  if (!parsed.success) return error(parsed.error.issues[0].message);
  const { userId, banned, reason } = parsed.data;

  const ctx = await loadActorAndTarget(userId);
  if (!ctx || !canBan(ctx.actor, ctx.target)) return error("Немає прав на цю дію");

  await db.batch([
    db
      .update(users)
      .set({ banned, banReason: banned ? reason : null, updatedAt: new Date() })
      .where(eq(users.id, userId)),
    // Блокування діє одразу: видаляємо всі сесії — користувача "викине" з усіх пристроїв
    ...(banned ? [db.delete(sessions).where(eq(sessions.userId, userId))] : []),
  ]);

  revalidatePath("/admin", "layout");
  return { status: "success", message: banned ? "Користувача заблоковано" : "Користувача розблоковано" };
}

// Видати / забрати права адміна. Роль (клієнт чи тренер) не змінюється —
// людина зберігає свій кабінет і отримує ще й адмін-панель.
export async function setAdmin(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const userId = String(formData.get("userId") ?? "");
  const grant = formData.get("grant") === "true";

  const ctx = await loadActorAndTarget(userId);
  if (!ctx || !canSetAdmin(ctx.actor, ctx.target, grant)) return error("Немає прав на цю дію");

  await db
    .update(users)
    .set({ adminRole: grant ? "admin" : null, updatedAt: new Date() })
    .where(eq(users.id, userId));

  revalidatePath("/", "layout"); // шапка з посиланням на панель — на всіх сторінках
  return { status: "success", message: grant ? "Права адміна видано" : "Права адміна забрано" };
}
