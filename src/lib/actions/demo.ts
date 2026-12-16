"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { DEMO_SLUG, prepareDemo } from "@/lib/demo";

// «Подивитися демо»: готуємо демо-дані й входимо як демо-тренер.
// nextCookies() у конфігурації Better Auth дозволяє встановити cookie сесії прямо з Server Action.
export async function startDemo() {
  const requestHeaders = await headers();
  const signIn = async (force: boolean) => {
    const { email, password } = await prepareDemo({ force });
    await auth.api.signInEmail({ body: { email, password }, headers: requestHeaders });
  };

  try {
    await signIn(false);
  } catch {
    // Пароль демо-тренера обчислюється з BETTER_AUTH_SECRET. Якщо демо створив сервер з іншим секретом
    // (CI, локальна розробка, ротація ключа) — пароль не підійде. Тоді перестворюємо демо й пробуємо ще раз.
    await signIn(true);
  }

  // redirect кидає спеціальний виняток, тому він поза try/catch
  redirect(`/dashboard/${DEMO_SLUG}`);
}
