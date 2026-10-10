// spec: specs/03-create-and-share.md § 4.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Poll type and suggestions", () => {
  test("Poll created with suggestions on shows Suggest something else on its vote page", async ({
    page,
    creator: _creator,
    browser,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new. Leave the switch on, enter title and two options (A, B).
    await page.goto("/polls/new");

    // Suggestions switch is on by default
    await expect(
      page.getByRole("switch", { name: "Let voters suggest options" }),
    ).toHaveAttribute("aria-checked", "true");

    await page.locator("#poll-title").fill("Suggestions on poll");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");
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

      // expect: Vote page shows A and B and a "Suggest something else" control
      await expect(
        signedOutPage.getByRole("heading", { name: "Suggestions on poll" }),
      ).toBeVisible();
      await expect(
        signedOutPage.getByRole("radio", { name: "A", exact: true }),
      ).toBeVisible();
      await expect(
        signedOutPage.getByRole("radio", { name: "B", exact: true }),
      ).toBeVisible();
      await expect(
        signedOutPage.getByRole("button", { name: "Suggest something else" }),
      ).toBeVisible();
    } finally {
      await signedOutCtx.close();
    }
  });
});
