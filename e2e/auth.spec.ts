import { expect, test } from "@playwright/test";

test.describe("Автентифікація", () => {
  test("закриті сторінки перекидають на вхід", async ({ page }) => {
    await page.goto("/my");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/profile");
    await expect(page).toHaveURL(/\/login/);
  });

  test("неправильний пароль показує помилку і не впускає", async ({ page }) => {
    await page.goto("/login");
    // .invalid — домен, якого не існує: такого акаунта точно немає
    await page.getByRole("textbox", { name: "Email" }).fill("nobody@e2e.invalid");
    await page.locator('input[name="password"]').fill("wrong-password-123");
    await page.getByRole("button", { name: "Увійти", exact: true }).click();

    await expect(page.locator("form p.text-red-600")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });
});
