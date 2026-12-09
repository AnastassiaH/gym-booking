"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();

  async function handleSignOut() {
    await authClient.signOut(); // видаляє сесію в базі та cookie в браузері
    router.push("/");
    router.refresh();
  }

  return (
    <button onClick={handleSignOut} className="text-sm text-zinc-500 hover:text-red-600">
      Вийти
    </button>
  );
}
