// spec: specs/03-create-and-share.md § 4.5
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Poll type and suggestions", () => {
  test.fixme("[KNOWN GAP] Pick up to N poll is created but the vote page offers a single-choice ballot", async ({
    page,
    creator: _creator,
    browser,
  }) => {
    // B1: Pick-up-to-N polls vote as single choice.
    // The create form offers "Pick up to N" but the ballot renders radios under "Pick one"
    // and the server takes one optionId and rejects a second vote.

    // 1. Starting state: signed-in creator on /polls/new.
    // Enter title, options Zebra/Apple/Mango, choose "Pick up to N" with maxChoices 3, create.
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Weekend hike?");
    await page.locator("#option-0").fill("Zebra");
    await page.locator("#option-1").fill("Apple");
    await page.getByRole("button", { name: "Add an option" }).click();
    await page.locator("#option-2").fill("Mango");
    await page.getByRole("radio", { name: "Pick up to N" }).click();
    await page.locator("#max-choices").fill("3");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Share step appears and the poll is created without error
    await expect(page.getByText("Poll created")).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "Weekend hike?" }),
    ).toBeVisible();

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

      // Known gap: the vote page shows "Pick one" with radio options
      // (spec expects a multi-select ballot where voter can pick up to 3)
      await expect(
        signedOutPage.getByRole("heading", { name: "Weekend hike?" }),
      ).toBeVisible();

      // Spec expectation (fails today):
      // expect: Voter can pick up to 3 options (checkboxes or multi-select ballot)
      await expect(
        signedOutPage.getByRole("checkbox", { name: "Zebra" }),
      ).toBeVisible();

      // Known gap (what the app actually does):
      // The vote page shows "Pick one" with radio options, not checkboxes
    } finally {
      await signedOutCtx.close();
    }
  });
});
