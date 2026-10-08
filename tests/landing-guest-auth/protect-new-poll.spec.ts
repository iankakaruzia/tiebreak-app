import { expect, test } from "../fixtures";

test.describe("Route protection", () => {
  test("Signed-out visit to /polls/new redirects to login", async ({
    page,
  }) => {
    await page.goto("/polls/new");
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Log in" }),
    ).toBeVisible();
  });
});
