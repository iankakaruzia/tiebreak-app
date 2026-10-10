// spec: specs/02-dashboard.md § 1.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("First run", () => {
  test("First-run New poll action opens poll creation", async ({
    page,
    creator: _creator,
  }) => {
    // Fixture: creator owns 0 polls. Go to /dashboard.
    await page.goto("/dashboard");

    // Click the 'New poll' link in main.
    await page
      .getByRole("main")
      .getByRole("link", { name: "New poll" })
      .click();

    // expect: URL becomes /polls/new
    await expect(page).toHaveURL(/\/polls\/new$/);

    // Go back and click the header 'New poll' link.
    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard$/);

    const headerNewPoll = page
      .getByRole("banner")
      .getByRole("link", { name: "New poll" });
    await headerNewPoll.click();

    // expect: URL is /polls/new again
    await expect(page).toHaveURL(/\/polls\/new$/);
  });
});
