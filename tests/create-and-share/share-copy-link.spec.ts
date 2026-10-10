// spec: specs/03-create-and-share.md § 5.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Share step", () => {
  test("Copy link writes the exact URL and announces Link copied", async ({
    page,
    creator: _creator,
    isMobile,
  }) => {
    test.fixme(
      isMobile,
      "[KNOWN GAP B19] Share step overflows and blocks Copy link on mobile",
    );

    // 1. Starting state: signed-in creator on /polls/new with clipboard permissions granted.
    // (permissions are set in playwright.config.ts for chromium)
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Copy link test");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");
    await page.getByRole("button", { name: "Create poll" }).click();
    await expect(page.getByText("Poll created")).toBeVisible();

    // Verify the role="status" region is initially empty
    const statusRegion = page.getByRole("status");
    await expect(statusRegion).toHaveText("");

    // Get the expected URL
    const shareUrlEl = page.getByTestId("poll-share-url");
    const expectedUrl = await shareUrlEl.textContent();
    expect(expectedUrl).toBeTruthy();

    // 2. Click "Copy link".
    await page.getByRole("button", { name: "Copy link" }).click();

    // expect: Status region shows "Link copied"
    await expect(statusRegion).toHaveText("Link copied");

    // expect: navigator.clipboard.readText() returns exactly the text of the poll-share-url element
    const clipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(clipboardText).toBe(expectedUrl);
  });
});
