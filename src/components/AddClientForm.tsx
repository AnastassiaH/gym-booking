"use client";

import Link from "next/link";
import { useActionState } from "react";
import { addOfflineClient, type ClientFormState } from "@/lib/actions/trainer-clients";

const initialState: ClientFormState = { status: "idle", message: "" };
const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-emerald-500 dark:border-zinc-700";

export function AddClientForm({ slug }: { slug: string }) {
  const [state, formAction, pending] = useActionState(addOfflineClient, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="slug" value={slug} />
      <label className="block space-y-1">
        <span className="text-sm font-medium">Ім’я</span>
        <input name="name" required minLength={2} maxLength={60} className={inputClass} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">
          Телефон <span className="font-normal text-zinc-500">(необов’язково)</span>
        </span>
        <input name="phone" type="tel" placeholder="+380 67 123 45 67" className={inputClass} />
      </label>
      {state.status === "error" && <p className="text-sm text-red-600">{state.message}</p>}
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button
          type="submit"
          disabled={pending}
          className="flex-1 rounded-lg bg-emerald-600 py-2 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {pending ? "Додаємо…" : "Додати клієнта"}
        </button>
        <Link
          href={`/dashboard/${slug}/clients`}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-center text-sm leading-6 dark:border-zinc-700"
        >
          Скасувати
        </Link>
      </div>
    </form>
  );
}
