// spec: specs/03-create-and-share.md § 6.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Failure and server enforcement", () => {
  test("Double-clicking Create poll creates only one poll", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Route polls.create to delay the request by about 1.5 s and count calls.
    let createCallCount = 0;
    await page.route("**/api/trpc/polls.create**", async (route) => {
      createCallCount++;
      // Delay ~1.5s then continue
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });

    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Double click test");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");

    const createButton = page.getByRole("button", { name: "Create poll" });

    // Double-click "Create poll"
    await createButton.dblclick();

    // expect: Button text becomes "Creating poll..." and is disabled immediately
    await expect(
      page.getByRole("button", { name: "Creating poll..." }),
    ).toBeDisabled();

    // Wait for the share step to appear
    await expect(page.getByText("Poll created")).toBeVisible({
      timeout: 10_000,
    });

    // expect: Exactly one polls.create request was made
    expect(createCallCount).toBe(1);

    // 2. Go to /dashboard.
    await page.getByRole("link", { name: "Back to dashboard" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    // expect: Exactly one poll with that title is listed
    const headings = page.getByRole("heading", { name: "Double click test" });
    await expect(headings).toHaveCount(1);
  });
});
