import { describe, expect, it } from "vitest";
import { buildFreeSlots, isDayOff, isoWeekday } from "./slots";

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

describe("buildFreeSlots: гнучкий графік", () => {
  it("дозволяє починати з кроком, меншим за тривалість (90 хв, крок 30)", () => {
    const result = buildFreeSlots({ ...base, durationMinutes: 90, stepMinutes: 30 });
    // 09:00–12:00: останній початок 10:30, бо тренування має закінчитися до 12:00
    expect(times(result)).toEqual(["09:00", "09:30", "10:00", "10:30"]);
  });

  it("після запису о 09:30 найближчий вільний початок — коли запис закінчився", () => {
    // Запис 09:30–11:00 за Києвом
    const busy = [{ startsAt: new Date("2026-12-14T07:30:00Z"), endsAt: new Date("2026-12-14T09:00:00Z") }];
    const result = buildFreeSlots({
      ...base,
      durationMinutes: 60,
      stepMinutes: 30,
      workingHours: [{ weekday: 1, startTime: "09:00", endTime: "13:00" }],
      busy,
    });
    expect(times(result)).toEqual(["11:00", "11:30", "12:00"]);
  });

  it("враховує кілька проміжків за день (перерва на обід)", () => {
    const result = buildFreeSlots({
      ...base,
      workingHours: [
        // навмисно не по порядку — функція має сама їх відсортувати
        { weekday: 1, startTime: "15:00", endTime: "17:00" },
        { weekday: 1, startTime: "09:00", endTime: "11:00" },
      ],
    });
    expect(times(result)).toEqual(["09:00", "10:00", "15:00", "16:00"]);
  });

  it("приймає час у форматі PostgreSQL (09:00:00)", () => {
    const result = buildFreeSlots({
      ...base,
      workingHours: [{ weekday: 1, startTime: "09:00:00", endTime: "11:00:00" }],
    });
    expect(times(result)).toEqual(["09:00", "10:00"]);
  });

  it("пропускає дні вихідних і відпусток", () => {
    const everyDay = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, startTime: "09:00", endTime: "10:00" }));
    const result = buildFreeSlots({
      ...base,
      days: 5, // пн 14.12 – пт 18.12
      workingHours: everyDay,
      timeOff: [
        { startDate: "2026-12-15", endDate: "2026-12-16" }, // відпустка вт–ср
        { startDate: "2026-12-18", endDate: "2026-12-18" }, // один вихідний у п'ятницю
      ],
    });
    expect(result.map((d) => d.date)).toEqual(["2026-12-14", "2026-12-17"]);
  });
});

describe("isDayOff", () => {
  it("включає першу й останню дату періоду", () => {
    const periods = [{ startDate: "2026-12-20", endDate: "2026-12-22" }];
    expect(isDayOff("2026-12-19", periods)).toBe(false);
    expect(isDayOff("2026-12-20", periods)).toBe(true);
    expect(isDayOff("2026-12-22", periods)).toBe(true);
    expect(isDayOff("2026-12-23", periods)).toBe(false);
  });
});

describe("isoWeekday", () => {
  it("рахує дні тижня з понеділка (1) до неділі (7)", () => {
    expect(isoWeekday("2026-12-14")).toBe(1);
    expect(isoWeekday("2026-12-13")).toBe(7);
  });
});
