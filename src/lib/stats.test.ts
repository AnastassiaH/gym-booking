import { describe, expect, it } from "vitest";
import { formatMonthShort, lastMonths, percent } from "./stats";

describe("lastMonths", () => {
  it("повертає місяці по порядку, включно з поточним", () => {
    expect(lastMonths("2026-12-11", 3)).toEqual(["2026-10", "2026-11", "2026-12"]);
  });

  it("правильно переходить через новий рік", () => {
    expect(lastMonths("2027-02-01", 4)).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });
});

describe("percent", () => {
  it("рахує частку й не ділить на нуль", () => {
    expect(percent(1, 4)).toBe(25);
    expect(percent(0, 0)).toBe(0);
  });
});

describe("formatMonthShort", () => {
  it("показує короткий місяць українською", () => {
    expect(formatMonthShort("2026-12")).toMatch(/груд/);
  });
});
