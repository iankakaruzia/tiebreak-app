import { expect, test } from "../fixtures";

test.describe("Guest dashboard", () => {
  test("Guest dashboard is reachable without a session and has correct title", async ({
    page,
  }) => {
    await page.goto("/dashboard?guest=1");
    await expect(page).toHaveURL(/\/dashboard\?guest=1$/);
    await expect(page).toHaveTitle("Morgan's polls · Tiebreak");
    await expect(page.getByText("Guest sample", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "Morgan's polls" }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "A read-only look at a crew mid-decision. Nothing here needs an account.",
      ),
    ).toBeVisible();

    await page.goto("/dashboard?guest=0");
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/dashboard?guest=true");
    await expect(page).toHaveURL(/\/login$/);
  });
});
