// spec: specs/03-create-and-share.md § 5.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Share step", () => {
  test("Share URL opens the vote page for signed-out visitors and the poll appears on the dashboard", async ({
    page,
    creator: _creator,
    browser,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new. Create a poll.
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Dashboard check");
    await page.locator("#option-0").fill("Red");
    await page.locator("#option-1").fill("Green");
    await page.getByRole("button", { name: "Add an option" }).click();
    await page.locator("#option-2").fill("Blue");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Share step shown
    await expect(page.getByText("Poll created")).toBeVisible();

    const shareUrlEl = page.getByTestId("poll-share-url");
    const shareUrl = await shareUrlEl.textContent();
    if (!shareUrl) {
      throw new Error("Expected the share URL to be present");
    }

    // 2. Open the share URL in a fresh signed-out context.
    const signedOutCtx = await browser.newContext();
    try {
      const signedOutPage = await signedOutCtx.newPage();
      await signedOutPage.goto(shareUrl);

      // expect: Vote page shows "Dashboard check" and options in order; no redirect to /login
      await expect(signedOutPage).not.toHaveURL(/\/(login|signup)/);
      await expect(
        signedOutPage.getByRole("heading", { name: "Dashboard check" }),
      ).toBeVisible();
      await expect(
        signedOutPage.getByRole("radio", { name: "Red" }),
      ).toBeVisible();
      await expect(
        signedOutPage.getByRole("radio", { name: "Green" }),
      ).toBeVisible();
      await expect(
        signedOutPage.getByRole("radio", { name: "Blue" }),
      ).toBeVisible();
    } finally {
      await signedOutCtx.close();
    }

    // 3. In the creator context click "Back to dashboard".
    await page.getByRole("link", { name: "Back to dashboard" }).click();

    // expect: Dashboard lists "Dashboard check" as an open poll
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { name: "Dashboard check" }),
    ).toBeVisible();
  });
});
