import { describe, expect, it } from "vitest";
import { buildWeek, weekRange, weekStartOf } from "./week";

const TZ = "Europe/Kyiv";
// Понеділок 14.12.2026; у грудні Київ = UTC+2
const base = {
  weekStart: "2026-12-14",
  today: "2026-12-14",
  nowMinutes: 0,
  minFreeMinutes: 60,
  timeOff: [],
  bookings: [],
  timeZone: TZ,
};
const monday = [
  { weekday: 1, startTime: "09:00", endTime: "13:00" },
  { weekday: 1, startTime: "14:00", endTime: "18:00" },
];

describe("weekStartOf", () => {
  it("повертає понеділок для будь-якого дня тижня", () => {
    expect(weekStartOf("2026-12-17")).toBe("2026-12-14"); // четвер
    expect(weekStartOf("2026-12-20")).toBe("2026-12-14"); // неділя
    expect(weekStartOf("2026-12-14")).toBe("2026-12-14");
  });
});

describe("buildWeek", () => {
  it("вільний час = робочі проміжки мінус записи", () => {
    const [day] = buildWeek({
      ...base,
      workingHours: monday,
      bookings: [
        {
          id: "b1",
          clientId: "c1",
          clientName: "Олена",
          startsAt: new Date("2026-12-14T08:00:00Z"), // 10:00 за Києвом
          endsAt: new Date("2026-12-14T09:00:00Z"),
        },
      ],
    });
    expect(day.bookings[0]).toMatchObject({ start: 600, end: 660 });
    expect(day.free).toEqual([
      { start: 540, end: 600 },
      { start: 660, end: 780 },
      { start: 840, end: 1080 },
    ]);
  });

  it("сьогодні вільне лише після поточного часу, а шматки коротші за тренування ховає", () => {
    const [day] = buildWeek({ ...base, nowMinutes: 12 * 60 + 30, workingHours: monday });
    expect(day.free).toEqual([{ start: 840, end: 1080 }]); // 12:30–13:00 коротше за годину
  });

  it("минулі дні без вільного часу", () => {
    const days = buildWeek({ ...base, today: "2026-12-15", workingHours: monday });
    expect(days[0].isPast).toBe(true);
    expect(days[0].free).toEqual([]);
  });

  it("вихідний: без робочого часу, з приміткою", () => {
    const [day] = buildWeek({
      ...base,
      workingHours: monday,
      timeOff: [{ startDate: "2026-12-14", endDate: "2026-12-16", note: "Відпустка" }],
    });
    expect(day.dayOff).toEqual({ note: "Відпустка" });
    expect(day.work).toEqual([]);
  });

  it("межі сітки округлюються до цілих годин", () => {
    const days = buildWeek({ ...base, workingHours: [{ weekday: 2, startTime: "08:30", endTime: "19:30" }] });
    expect(weekRange(days)).toEqual({ start: 480, end: 1200 });
  });
});
