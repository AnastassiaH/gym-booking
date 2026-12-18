"use server";

import { and, eq, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { bookings, trainerProfiles } from "@/db/schema";
import type { BookingState } from "@/lib/actions/booking";
import { isSlotAvailable } from "@/lib/availability";
import { isSlotTakenError } from "@/lib/db-errors";
import { canSelfBook } from "@/lib/self-booking";
import { notifyTrainer, trainerEmails, when } from "@/lib/notify-trainer";
import { getSession } from "@/lib/session";

// Спільна перевірка: увійшов клієнт, і запис справді його, активний і ще не минув.
// Без цієї перевірки будь-хто міг би підставити чужий bookingId у форму.
async function findOwnUpcomingBooking(bookingId: string) {
  const session = await getSession();
  if (!session || session.user.role !== "client") return null;
  const clientName = session.user.name;

  const [booking] = await db
    .select()
    .from(bookings)
    .where(
      and(
        eq(bookings.id, bookingId),
        eq(bookings.clientId, session.user.id),
        eq(bookings.status, "booked"),
        gte(bookings.startsAt, new Date()),
      ),
    );
  return booking ? { ...booking, clientName } : null;
}

// Скасування: запис стає "cancelled", тренування з пакета НЕ списується
// (у підрахунку пакета враховуються лише записи зі статусом "booked")
export async function cancelBooking(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const booking = await findOwnUpcomingBooking(String(formData.get("bookingId") ?? ""));
  if (!booking) return { status: "error", message: "Запис не знайдено або його вже не можна скасувати" };

  await db.update(bookings).set({ status: "cancelled" }).where(eq(bookings.id, booking.id));

  const [trainer] = await db.select().from(trainerProfiles).where(eq(trainerProfiles.id, booking.trainerId));
  if (trainer) {
    const email = trainerEmails.cancelled(booking.clientName, when(booking.startsAt, trainer));
    await notifyTrainer(trainer, email.subject, email.intro, booking.startsAt);
  }

  // Перечитати сторінку "Мої тренування" з новими даними
  revalidatePath("/my"); // вкладка «Найближчі»
  revalidatePath("/my/history");
  return { status: "success", message: "Тренування скасовано" };
}

// Перенесення на інший вільний час того самого тренера
export async function rescheduleBooking(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const booking = await findOwnUpcomingBooking(String(formData.get("bookingId") ?? ""));
  if (!booking) return { status: "error", message: "Запис не знайдено або його вже не можна перенести" };

  const startsAt = new Date(String(formData.get("startsAt") ?? ""));
  if (Number.isNaN(startsAt.getTime())) return { status: "error", message: "Некоректний час" };

  const [trainer] = await db.select().from(trainerProfiles).where(eq(trainerProfiles.id, booking.trainerId));
  if (!trainer) return { status: "error", message: "Тренера не знайдено" };

  // Якщо тренер вимкнув самозапис — переносити теж лише через тренера (скасувати можна завжди)
  if (!(await canSelfBook(trainer.id, booking.clientId))) {
    return { status: "error", message: "Перенести тренування можна лише через тренера" };
  }

  // Тривалість лишається тією ж, що й у запису; власний запис не вважаємо зайнятим часом
  const durationMs = booking.endsAt.getTime() - booking.startsAt.getTime();
  const options = { excludeBookingId: booking.id, durationMinutes: Math.round(durationMs / 60_000) };
  if (!(await isSlotAvailable(trainer, startsAt, options))) {
    return { status: "error", message: "Цей час уже недоступний. Оберіть інший" };
  }

  try {
    await db
      .update(bookings)
      .set({ startsAt, endsAt: new Date(startsAt.getTime() + durationMs), reminderSentAt: null })
      .where(eq(bookings.id, booking.id));
  } catch (error) {
    if (isSlotTakenError(error)) {
      return { status: "error", message: "Цей час щойно зайняли. Оберіть інший" };
    }
    throw error;
  }

  const email = trainerEmails.moved(booking.clientName, when(booking.startsAt, trainer), when(startsAt, trainer));
  await notifyTrainer(trainer, email.subject, email.intro, startsAt);

  // redirect кидає спеціальний виняток, тому він поза try/catch
  redirect("/my?moved=1");
}
