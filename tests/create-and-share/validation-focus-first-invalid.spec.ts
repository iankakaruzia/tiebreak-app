// spec: specs/03-create-and-share.md § 3.7
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Validation", () => {
  test("First invalid field wins when several sections are invalid", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Fill title and Option 1 only, clear Closing date and choose "Pick up to N" with Maximum picks 1. Submit.
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Focus order test");
    await page.locator("#option-0").fill("A");
    // Leave Option 2 empty
    await page.locator("#option-1").fill("");
    await page.locator("#closing-date").fill("");
    await page
      .getByRole("radiogroup", { name: "How many picks" })
      .locator("label", { hasText: "Pick up to N" })
      .click();
    await page.locator("#max-choices").fill("1");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Errors on Option 2, Closing date and Maximum picks; focus is on Option 2, not on later fields
    await expect(page.locator("#option-1-error")).toHaveText("Add an option.");
    await expect(page.locator("#closing-date-error")).toBeVisible();
    await expect(page.locator("#max-choices-error")).toBeVisible();
    await expect(page.locator("#option-1")).toBeFocused();

    // 2. Fix Option 2 and submit again.
    await page.locator("#option-1").fill("B");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Focus moves to Closing date; errors for Option 2 are gone while others remain
    await expect(page.locator("#option-1-error")).toHaveCount(0);
    await expect(page.locator("#closing-date-error")).toBeVisible();
    await expect(page.locator("#max-choices-error")).toBeVisible();
    await expect(page.locator("#closing-date")).toBeFocused();

    // 3. Fix the date and submit.
    await page.locator("#closing-date").fill("2030-06-15");
    await page.locator("#closing-time").fill("19:00");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Focus moves to #max-choices; after fixing it the poll is created
    await expect(page.locator("#closing-date-error")).toHaveCount(0);
    await expect(page.locator("#max-choices")).toBeFocused();

    await page.locator("#max-choices").fill("2");
    await page.getByRole("button", { name: "Create poll" }).click();

    await expect(page.getByText("Poll created")).toBeVisible();
  });
});
