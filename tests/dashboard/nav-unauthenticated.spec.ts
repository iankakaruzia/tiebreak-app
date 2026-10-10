// spec: specs/02-dashboard.md § 4.5
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Navigation", () => {
  test("Unauthenticated visitor is redirected to login", async ({ page }) => {
    // Fixture: none; use a context without the creator cookie (no creator fixture used).
    await page.goto("/dashboard");

    // expect: URL becomes /login
    await expect(page).toHaveURL(/\/login$/);

    // expect: No creator polls or counts line are visible
    await expect(page.getByText(/\d+ open · \d+ settled/)).toHaveCount(0);
    await expect(page.getByRole("article")).toHaveCount(0);
  });
});
