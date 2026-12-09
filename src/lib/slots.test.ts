import { describe, expect, it } from "vitest";
import { buildFreeSlots, isoWeekday } from "./slots";

// 14.12.2026 — понеділок. "now" задаємо явно, щоб тести не залежали від сьогоднішньої дати.
const MONDAY = "2026-12-14";
const BEFORE = new Date("2026-12-01T00:00:00Z");
const TZ = "Europe/Kyiv";

const base = {
  today: MONDAY,
  days: 1,
  durationMinutes: 60,
  workingHours: [{ weekday: 1, startTime: "09:00", endTime: "12:00" }],
  busy: [],
  timeZone: TZ,
  now: BEFORE,
};

const times = (result: ReturnType<typeof buildFreeSlots>) => result.flatMap((day) => day.slots.map((s) => s.time));

describe("buildFreeSlots", () => {
  it("ділить робочий час на слоти заданої тривалості", () => {
    expect(times(buildFreeSlots(base))).toEqual(["09:00", "10:00", "11:00"]);
  });

  it("не створює слот, який виходить за кінець робочого дня", () => {
    const result = buildFreeSlots({
      ...base,
      workingHours: [{ weekday: 1, startTime: "09:00", endTime: "11:30" }],
    });
    expect(times(result)).toEqual(["09:00", "10:00"]);
  });

  it("пропускає вихідні дні", () => {
    // Понеділок робочий, вівторок — ні
    const result = buildFreeSlots({ ...base, days: 2 });
    expect(result.map((d) => d.date)).toEqual([MONDAY]);
  });

  it("прибирає зайняті слоти", () => {
    const busy = [{ startsAt: new Date("2026-12-14T08:00:00Z"), endsAt: new Date("2026-12-14T09:00:00Z") }]; // 10:00–11:00 за Києвом
    expect(times(buildFreeSlots({ ...base, busy }))).toEqual(["09:00", "11:00"]);
  });

  it("прибирає слоти, які лише частково перетинаються із записом", () => {
    // Запис 09:30–10:30 зачіпає і слот 09:00, і слот 10:00
    const busy = [{ startsAt: new Date("2026-12-14T07:30:00Z"), endsAt: new Date("2026-12-14T08:30:00Z") }];
    expect(times(buildFreeSlots({ ...base, busy }))).toEqual(["11:00"]);
  });

  it("не показує слоти, які вже минули", () => {
    const now = new Date("2026-12-14T08:15:00Z"); // 10:15 за Києвом
    expect(times(buildFreeSlots({ ...base, now }))).toEqual(["11:00"]);
  });

  it("враховує часовий пояс і перехід на літній час", () => {
    // Взимку Київ UTC+2, влітку UTC+3: 09:00 за Києвом — різний момент в UTC
    const [winter] = buildFreeSlots(base);
    expect(winter.slots[0].startsAt).toBe("2026-12-14T07:00:00.000Z");

    const [summer] = buildFreeSlots({ ...base, today: "2026-07-06", now: new Date("2026-07-01T00:00:00Z") });
    expect(summer.slots[0].startsAt).toBe("2026-07-06T06:00:00.000Z");
  });
});

describe("isoWeekday", () => {
  it("рахує дні тижня з понеділка (1) до неділі (7)", () => {
    expect(isoWeekday("2026-12-14")).toBe(1);
    expect(isoWeekday("2026-12-13")).toBe(7);
  });
});
