"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { UsersFilter } from "@/lib/admin";
import { USER_FILTERS } from "@/lib/user-filters";
import { Select } from "../Select";

const DEBOUNCE_MS = 300;

// Живий пошук: результати оновлюються, щойно користувач перестав друкувати (debounce),
// а фільтр ролі — одразу. Стан живе в адресі (?q=&role=): сторінку можна оновити чи надіслати посиланням.
// Без JavaScript це звичайна GET-форма — Enter у полі пошуку теж працює.
export function UserFilters({ query, role }: { query: string; role?: UsersFilter }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [text, setText] = useState(query);
  const [roleValue, setRoleValue] = useState<string>(role ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Прибираємо таймер, якщо сторінку закрили посеред набору
  useEffect(() => () => clearTimeout(timer.current), []);

  function apply(nextText: string, nextRole: string) {
    const params = new URLSearchParams();
    if (nextText.trim()) params.set("q", nextText.trim());
    if (nextRole) params.set("role", nextRole);
    // Новий пошук — з першої сторінки. replace, а не push: кожна літера не має засмічувати історію "Назад"
    startTransition(() => router.replace(`/admin/users${params.size ? `?${params}` : ""}`, { scroll: false }));
  }

  return (
    <form
      role="search"
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        clearTimeout(timer.current);
        apply(text, roleValue);
      }}
    >
      <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm">
        Пошук
        <input
          name="q"
          type="search"
          value={text}
          onChange={(e) => {
            const value = e.target.value;
            setText(value);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => apply(value, roleValue), DEBOUNCE_MS);
          }}
          placeholder="Ім'я або email"
          className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:border-zinc-700"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Роль
        <Select
          name="role"
          value={roleValue}
          onChange={(e) => {
            setRoleValue(e.target.value);
            clearTimeout(timer.current);
            apply(text, e.target.value);
          }}
          className="text-sm"
        >
          <option value="">Усі ролі</option>
          {USER_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </Select>
      </label>
      {/* Індикатор, поки сервер шукає; aria-live — скрінрідер теж почує */}
      <p aria-live="polite" className="h-9 py-2 text-sm text-zinc-500">
        {isPending ? "Шукаємо…" : ""}
      </p>
    </form>
  );
}
