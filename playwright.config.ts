import { defineConfig, devices } from "@playwright/test";

// E2E-тести: справжній браузер проти локального сервера.
// Локально — npm run dev; у CI (GitHub Actions) — зібраний сайт (npm run start), як на проді.
// Працюють з базою dev. Тести НЕ створюють реальних користувачів:
// перевіряють публічні сторінки й демо-кабінет, який і так скидається сам.
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000, // перший запит до dev-сервера компілює сторінку — це повільно
  expect: { timeout: 15_000 },
  fullyParallel: false, // демо-акаунт один на всіх — не смикаємо його паралельно
  workers: 1,
  retries: isCI ? 1 : 0,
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
    // У CI сайт уже зібраний окремим кроком (next build), тут лише запускаємо
    command: isCI ? "npm run start" : "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !isCI, // локально: якщо dev-сервер уже запущений — використовуємо його
    timeout: 120_000,
  },
});
