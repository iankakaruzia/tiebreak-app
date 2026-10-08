import { expect, test } from "../fixtures";

test.describe("Route protection", () => {
  test("Signed-out visit to /dashboard redirects to login", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Log in" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: /'s polls$/ })).toHaveCount(
      0,
    );
    await expect(page.getByRole("link", { name: "New poll" })).toHaveCount(0);
  });
});
