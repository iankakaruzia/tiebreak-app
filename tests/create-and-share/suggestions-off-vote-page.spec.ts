// spec: specs/03-create-and-share.md § 4.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Poll type and suggestions", () => {
  test("Poll created with suggestions off has no suggestion link on its vote page", async ({
    page,
    creator: _creator,
    browser,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new. Turn the switch off, enter title and two options, create.
    await page.goto("/polls/new");
    await page
      .getByRole("switch", { name: "Let voters suggest options" })
      .click();
    await expect(
      page.getByRole("switch", { name: "Let voters suggest options" }),
    ).toHaveAttribute("aria-checked", "false");

    await page.locator("#poll-title").fill("No suggestions poll");
    await page.locator("#option-0").fill("Option A");
    await page.locator("#option-1").fill("Option B");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Share step appears
    await expect(page.getByText("Poll created")).toBeVisible();

    const shareUrlEl = page.getByTestId("poll-share-url");
    const shareUrl = await shareUrlEl.textContent();
    if (!shareUrl) {
      throw new Error("Expected the share URL to be present");
    }

    // 2. Open the share URL in a signed-out context.
    const signedOutCtx = await browser.newContext();
    try {
      const signedOutPage = await signedOutCtx.newPage();
      await signedOutPage.goto(shareUrl);

      // expect: Vote page lists the options and contains no "Suggest something else" control
      await expect(
        signedOutPage.getByRole("heading", { name: "No suggestions poll" }),
      ).toBeVisible();
      await expect(
        signedOutPage.getByRole("radio", { name: "Option A" }),
      ).toBeVisible();
      await expect(
        signedOutPage.getByRole("radio", { name: "Option B" }),
      ).toBeVisible();
      await expect(
        signedOutPage.getByRole("button", { name: "Suggest something else" }),
      ).toHaveCount(0);
    } finally {
      await signedOutCtx.close();
    }
  });
});
