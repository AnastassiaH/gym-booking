"use client"; // межі помилок (error boundaries) — завжди клієнтські компоненти

import { ErrorState } from "@/components/ErrorState";

// Ловить помилки на будь-якій сторінці: замість «білого екрана» чи технічного тексту —
// повідомлення і кнопка «Спробувати ще раз». Шапка й футер лишаються на місці.
// retry() заново завантажує дані й перемальовує сторінку.
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorState error={error} retry={retry} />;
}
