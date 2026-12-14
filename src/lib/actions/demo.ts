"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { DEMO_SLUG, prepareDemo } from "@/lib/demo";

// «Подивитися демо»: готуємо демо-дані й входимо як демо-тренер.
// nextCookies() у конфігурації Better Auth дозволяє встановити cookie сесії прямо з Server Action.
export async function startDemo() {
  const { email, password } = await prepareDemo();
  await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
  redirect(`/dashboard/${DEMO_SLUG}`);
}
