// Машина станів оплати пакета: які переходи дозволені й кому.
// Чиста логіка без бази — покрита unit-тестами. Серверні дії спершу питають canTransition.
import type { PaymentStatus } from "@/db/schema";

export type PaymentActor = "client" | "trainer";
export type PaymentAction = "report" | "confirm" | "reject" | "revoke";

type Transition = { from: PaymentStatus[]; to: PaymentStatus; actor: PaymentActor };

export const PAYMENT_TRANSITIONS: Record<PaymentAction, Transition> = {
  // Клієнт: «Я оплатив(ла)»
  report: { from: ["unpaid"], to: "pending", actor: "client" },
  // Тренер: підтвердити оплату — і після запиту клієнта, і одразу (наприклад, готівкою)
  confirm: { from: ["unpaid", "pending"], to: "paid", actor: "trainer" },
  // Тренер: гроші не надійшли — повернути запит
  reject: { from: ["pending"], to: "unpaid", actor: "trainer" },
  // Тренер: позначив оплаченим помилково
  revoke: { from: ["paid"], to: "unpaid", actor: "trainer" },
};

export function canTransition(action: PaymentAction, from: PaymentStatus, actor: PaymentActor) {
  const transition = PAYMENT_TRANSITIONS[action];
  return transition.actor === actor && transition.from.includes(from);
}

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Не оплачено",
  pending: "Очікує підтвердження",
  paid: "Оплачено",
};
