import { expect, test, type Page } from "@playwright/test";

async function openDemo(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Подивитися демо-кабінет" }).click();
  await expect(page).toHaveURL(/\/dashboard\/demo/);
}

test.describe("Демо-кабінет тренера", () => {
  test("відкривається одним кліком і показує тижневий календар", async ({ page }) => {
    await openDemo(page);

    await expect(page.getByText("Ви в демо-кабінеті")).toBeVisible();
    // exact: без нього "Тиждень" збігся б і з "Попередній тиждень" / "Наступний тиждень"
    await expect(page.getByRole("link", { name: "Тиждень", exact: true })).toHaveAttribute("aria-current", "page");
    // У демо є записи цього тижня
    await expect(page.getByRole("link", { name: /Олена Мороз|Марко Савчук|Андрій Ткач/ }).first()).toBeVisible();

    // Гортаємо на наступний тиждень і назад
    await page.getByRole("link", { name: "Наступний тиждень" }).click();
    await expect(page).toHaveURL(/week=/);
    await page.getByRole("link", { name: "Цей тиждень", exact: true }).click();
    await expect(page).not.toHaveURL(/week=/);
  });

  test("сторінка клієнта: вкладки й статус оплати пакета", async ({ page }) => {
    await openDemo(page);
    await page.getByRole("link", { name: "Клієнти", exact: true }).click();
    await page.getByRole("link", { name: /Марко Савчук/ }).first().click();

    await expect(page.getByRole("heading", { level: 1, name: /Марко Савчук/ })).toBeVisible();
    await page.getByRole("link", { name: /^Пакети/ }).click();
    // Марко повідомив про оплату — тренер бачить статус і кнопку підтвердження
    // filter({ visible: true }): попередня вкладка («Огляд») лишається в DOM прихованою (React <Activity>),
    // і в ній теж є цей значок. getByRole приховані елементи пропускає сам, getByText — ні.
    await expect(page.getByText("Очікує підтвердження").filter({ visible: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Підтвердити оплату" })).toBeVisible();
  });

  test("у демо не можна змінити профіль", async ({ page }) => {
    await openDemo(page);
    await page.goto("/profile");

    await page.getByLabel(/^Ім.я$/).fill("Хтось інший");
    await page.getByRole("button", { name: "Зберегти" }).first().click();
    await expect(page.getByText("У демо-режимі це недоступно")).toBeVisible();
  });
});
