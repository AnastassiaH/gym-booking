import Link from "next/link";
import { Suspense } from "react";
import { UserRow } from "@/components/admin/UserRow";
import { UserFilters } from "@/components/admin/UserFilters";
import { getAdminUsers, requireAdmin, type UsersFilter } from "@/lib/admin";
import { USER_FILTERS } from "@/lib/user-filters";


// Вкладка «Користувачі»: пошук, фільтр за роллю, блокування й права адміна.
// Фільтри (UserFilters) оновлюють адресу, а ця серверна сторінка читає її й шукає в базі.
async function Users({ searchParams }: PageProps<"/admin/users">) {
  const session = await requireAdmin();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : "";
  const role = USER_FILTERS.some((f) => f.value === params.role) ? (params.role as UsersFilter) : undefined;
  const page = Math.max(1, Number(params.page) || 1);

  const { rows, total, pages } = await getAdminUsers({ query, role, page });
  const pageHref = (p: number) => {
    const sp = new URLSearchParams({ ...(query && { q: query }), ...(role && { role }), page: String(p) });
    return `/admin/users?${sp}`;
  };

  return (
    <div className="space-y-6">
      <UserFilters query={query} role={role} />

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
