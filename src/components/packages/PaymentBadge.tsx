import type { PaymentStatus } from "@/db/schema";
import { PAYMENT_LABELS } from "@/lib/payment";

const STYLES: Record<PaymentStatus, string> = {
  unpaid: "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  pending: "bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
  paid: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
};
// Значок + текст: статус видно не лише кольором
const ICONS: Record<PaymentStatus, string> = { unpaid: "!", pending: "…", paid: "✓" };

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}>
      <span aria-hidden="true">{ICONS[status]}</span>
      {PAYMENT_LABELS[status]}
    </span>
  );
}
