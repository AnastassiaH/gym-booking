import { defineConfig, devices } from "@playwright/test";

// E2E-тести: справжній браузер проти локального сервера (npm run dev).
// База спільна з продом, тому тести НЕ створюють реальних користувачів:
// перевіряють публічні сторінки й демо-кабінет, який і так скидається сам.
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000, // перший запит до dev-сервера компілює сторінку — це повільно
  expect: { timeout: 15_000 },
  fullyParallel: false, // демо-акаунт один на всіх — не смикаємо його паралельно
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3000",
    locale: "uk-UA",
    timezoneId: "Europe/Kyiv",
    trace: "retain-on-failure", // при падінні — запис кроків, скриншоти й DOM
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // Головну перевіряємо ще й на телефоні
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /landing\.spec\.ts/ },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true, // якщо dev-сервер уже запущений — використовуємо його
    timeout: 120_000,
  },
});
