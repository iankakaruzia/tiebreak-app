import { expect, test } from "../fixtures";

test.describe("Auth screens", () => {
  test("Switch links navigate between login and signup", async ({ page }) => {
    const main = page.getByRole("main");
    const nav = page.getByRole("navigation", { name: "Auth navigation" });

    await page.goto("/login");
    await main.getByRole("link", { name: "Sign up" }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(page.getByRole("heading", { name: "Sign up" })).toBeVisible();

    await main.getByRole("link", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();

    await nav.getByRole("link", { name: "Sign up" }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(page.getByRole("heading", { name: "Sign up" })).toBeVisible();

    await nav.getByRole("link", { name: "tiebreak", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Stop the group chat going in circles",
      }),
    ).toBeVisible();
  });
});
