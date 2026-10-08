import { expect, test } from "../fixtures";

test.describe("Guest dashboard", () => {
  test.fixme("[KNOWN GAP] Guest can open a live poll, a settled result and the pending suggestion", async ({
    page,
  }) => {
    const cardFor = (title: string) =>
      page.getByRole("article").filter({
        has: page.getByRole("heading", { name: title }),
      });

    await page.goto("/dashboard?guest=1");
    const pizzaTitle = "Pizza night: what are we ordering?";
    await cardFor(pizzaTitle).getByRole("link").first().click();
    await expect(page).not.toHaveURL(/\/dashboard\?guest=1$/);
    await expect(page.getByRole("heading", { name: pizzaTitle })).toBeVisible();
    await expect(page.getByText(/\d+ votes?/).first()).toBeVisible();

    await page.goto("/dashboard?guest=1");
    const mealTitle = "Meal out: which date works?";
    await cardFor(mealTitle).getByRole("link").first().click();
    await expect(page).not.toHaveURL(/\/dashboard\?guest=1$/);
    await expect(page.getByRole("heading", { name: mealTitle })).toBeVisible();

    await page.goto("/dashboard?guest=1");
    const suggestion = cardFor(pizzaTitle).getByRole("link", {
      name: /suggestion/i,
    });
    await expect(suggestion).toBeVisible();
    await suggestion.click();
    await expect(page).not.toHaveURL(/\/dashboard\?guest=1$/);
    await expect(page.getByText(/suggestion/i).first()).toBeVisible();
  });
});
