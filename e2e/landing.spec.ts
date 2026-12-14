import { expect, test } from "@playwright/test";

test.describe("Головна для гостя", () => {
  test("показує заголовок, приклад розкладу й кнопки", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Розклад, у який клієнти записуються самі");
    await expect(page.getByRole("link", { name: "Створити кабінет тренера" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Подивитися демо-кабінет" })).toBeVisible();
    // Приклад календаря має підпис для скрінрідерів
    await expect(page.getByText("Приклад тижневого розкладу тренера")).toBeAttached();
  });

  test("веде до входу й каталогу тренерів", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("main").getByRole("link", { name: "Увійти" }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/");
    await page.getByRole("link", { name: "Відкрити каталог" }).click();
    await expect(page).toHaveURL(/\/find/);
    await expect(page.getByRole("heading", { name: "Знайти тренера" })).toBeVisible();
  });
});
