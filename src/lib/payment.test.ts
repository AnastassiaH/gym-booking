import { describe, expect, it } from "vitest";
import { canTransition } from "./payment";

describe("машина станів оплати", () => {
  it("клієнт може лише повідомити про оплату неоплаченого пакета", () => {
    expect(canTransition("report", "unpaid", "client")).toBe(true);
    expect(canTransition("report", "pending", "client")).toBe(false); // уже повідомив
    expect(canTransition("report", "paid", "client")).toBe(false);
  });

  it("клієнт не може сам підтвердити оплату", () => {
    expect(canTransition("confirm", "pending", "client")).toBe(false);
    expect(canTransition("confirm", "unpaid", "client")).toBe(false);
  });

  it("тренер підтверджує оплату і після запиту, і одразу (готівкою)", () => {
    expect(canTransition("confirm", "pending", "trainer")).toBe(true);
    expect(canTransition("confirm", "unpaid", "trainer")).toBe(true);
    expect(canTransition("confirm", "paid", "trainer")).toBe(false);
  });

  it("відхилити можна лише запит, що очікує", () => {
    expect(canTransition("reject", "pending", "trainer")).toBe(true);
    expect(canTransition("reject", "unpaid", "trainer")).toBe(false);
  });

  it("тренер може скасувати помилково позначену оплату", () => {
    expect(canTransition("revoke", "paid", "trainer")).toBe(true);
    expect(canTransition("revoke", "pending", "trainer")).toBe(false);
  });
});
