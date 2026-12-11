import { describe, expect, it } from "vitest";
import { formatDuration, intervalsSchema, validateIntervals } from "./schedule";

describe("validateIntervals", () => {
  it("приймає день з перервою", () => {
    expect(
      validateIntervals([
        { weekday: 1, startTime: "09:00", endTime: "13:00" },
        { weekday: 1, startTime: "15:00", endTime: "19:00" },
      ]),
    ).toBeNull();
  });

  it("дозволяє проміжки, що стикуються впритул (13:00 і 13:00)", () => {
    expect(
      validateIntervals([
        { weekday: 2, startTime: "09:00", endTime: "13:00" },
        { weekday: 2, startTime: "13:00", endTime: "15:00" },
      ]),
    ).toBeNull();
  });

  it("знаходить перетин проміжків, навіть якщо вони не по порядку", () => {
    expect(
      validateIntervals([
        { weekday: 3, startTime: "12:00", endTime: "16:00" },
        { weekday: 3, startTime: "09:00", endTime: "13:00" },
      ]),
    ).toMatch(/Середа: проміжки 09:00–13:00 і 12:00–16:00 перетинаються/);
  });

  it("не дає кінцю бути раніше за початок", () => {
    expect(validateIntervals([{ weekday: 5, startTime: "18:00", endTime: "09:00" }])).toMatch(/раніше за кінець/);
  });

  it("однакові години в різні дні — не перетин", () => {
    expect(
      validateIntervals([
        { weekday: 1, startTime: "09:00", endTime: "18:00" },
        { weekday: 2, startTime: "09:00", endTime: "18:00" },
      ]),
    ).toBeNull();
  });
});

describe("intervalsSchema", () => {
  it("вимагає хоча б один проміжок і правильний формат часу", () => {
    expect(intervalsSchema.safeParse([]).success).toBe(false);
    expect(intervalsSchema.safeParse([{ weekday: 1, startTime: "9:00", endTime: "18:00" }]).success).toBe(false);
    expect(intervalsSchema.safeParse([{ weekday: 1, startTime: "09:00", endTime: "18:00" }]).success).toBe(true);
  });
});

describe("formatDuration", () => {
  it("показує тривалість по-людськи", () => {
    expect(formatDuration(45)).toBe("45 хв");
    expect(formatDuration(60)).toBe("1 год");
    expect(formatDuration(90)).toBe("1 год 30 хв");
  });
});
