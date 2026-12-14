import Link from "next/link";
import { Suspense } from "react";
import { UserRow } from "@/components/admin/UserRow";
import { Select } from "@/components/Select";
import { getAdminUsers, requireAdmin, type UsersFilter } from "@/lib/admin";

const FILTERS: { value: UsersFilter; label: string }[] = [
  { value: "client", label: "Клієнти" },
  { value: "trainer", label: "Тренери" },
  { value: "admins", label: "Адміни" },
];

const input =
  "rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-emerald-500 dark:border-zinc-700";

// Вкладка «Користувачі»: пошук, фільтр за роллю, блокування й права адміна.
// Фільтри — звичайна GET-форма: стан живе в адресі, сторінку можна оновити чи надіслати посилання.
async function Users({ searchParams }: PageProps<"/admin/users">) {
  const session = await requireAdmin();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : "";
  const role = FILTERS.some((f) => f.value === params.role) ? (params.role as UsersFilter) : undefined;
  const page = Math.max(1, Number(params.page) || 1);

  const { rows, total, pages } = await getAdminUsers({ query, role, page });
  const pageHref = (p: number) => {
    const sp = new URLSearchParams({ ...(query && { q: query }), ...(role && { role }), page: String(p) });
    return `/admin/users?${sp}`;
  };

  return (
    <div className="space-y-6">
      <form className="flex flex-wrap items-end gap-3" role="search">
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm">
          Пошук
          <input name="q" defaultValue={query} placeholder="Ім'я або email" className={input} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Роль
          {/* Наш Select: власна стрілка з відступом від краю, як в інших полях */}
          <Select name="role" defaultValue={role ?? ""} className="text-sm">
            <option value="">Усі ролі</option>
            {FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </Select>
        </label>
        <button type="submit" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700">
          Знайти
        </button>
      </form>

      <p className="text-sm text-zinc-500">Знайдено: {total}</p>

      {rows.length === 0 ? (
        <p className="text-zinc-500">Нікого не знайдено. Спробуйте інший запит або роль.</p>
      ) : (
        <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 px-4 dark:divide-zinc-800 dark:border-zinc-800">
          {rows.map((user) => (
            <UserRow
              key={user.id}
              user={user}
              actor={{ id: session.user.id, role: session.user.role, adminRole: session.user.adminRole }}
            />
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Сторінки" className="flex items-center justify-center gap-3 text-sm">
          {page > 1 && (
            <Link href={pageHref(page - 1)} className="rounded-lg border border-zinc-300 px-3 py-1.5 dark:border-zinc-700">
              Попередня
            </Link>
          )}
          <span className="text-zinc-500">
            {page} з {pages}
          </span>
          {page < pages && (
            <Link href={pageHref(page + 1)} className="rounded-lg border border-zinc-300 px-3 py-1.5 dark:border-zinc-700">
              Наступна
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}

export default function AdminUsersPage(props: PageProps<"/admin/users">) {
  return (
    <Suspense fallback={<p className="text-zinc-500">Завантаження…</p>}>
      <Users {...props} />
    </Suspense>
  );
}
