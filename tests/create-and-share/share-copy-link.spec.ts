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

    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Copy link test");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");
    await page.getByRole("button", { name: "Create poll" }).click();
    await expect(page.getByText("Poll created")).toBeVisible();

    const statusRegion = page.getByRole("status");
    await expect(statusRegion).toHaveText("");

    const shareUrlEl = page.getByTestId("poll-share-url");
    const expectedUrl = await shareUrlEl.textContent();
    expect(expectedUrl).toBeTruthy();

    await page.getByRole("button", { name: "Copy link" }).click();

    await expect(statusRegion).toHaveText("Link copied");

    const clipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(clipboardText).toBe(expectedUrl);
  });
});
