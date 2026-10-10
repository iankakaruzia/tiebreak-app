// spec: specs/03-create-and-share.md § 7.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Navigation, responsive and keyboard", () => {
  test("Cancel returns to the dashboard without creating a poll", async ({
    page,
    creator: _creator,
  }) => {
    // Get the initial state of the dashboard (poll count).
    await page.goto("/dashboard");
    const initialPollCount = await page.getByRole("article").count();

    // 1. Starting state: signed-in creator on /polls/new.
    // Type a title and one option, then click "Cancel".
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Should not be created");
    await page.locator("#option-0").fill("Abandoned option");
    await page.getByRole("link", { name: "Cancel" }).click();

    // expect: URL becomes /dashboard; the typed values are discarded
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { name: "Should not be created" }),
    ).toHaveCount(0);

    // 2. Inspect the dashboard.
    // expect: No new poll is listed (poll count unchanged)
    const finalPollCount = await page.getByRole("article").count();
    expect(finalPollCount).toBe(initialPollCount);
  });
});
