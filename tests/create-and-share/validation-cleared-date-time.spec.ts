// spec: specs/03-create-and-share.md § 3.5
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Validation", () => {
  test("Cleared closing date or time is rejected", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new. Fill title and options, clear Closing date.
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Clear date test");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");
    await page.locator("#closing-date").fill("");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Alert "Choose a closing date." only under Closing date; focus on Closing date
    await expect(page.locator("#closing-date-error")).toHaveText(
      "Choose a closing date.",
    );
    await expect(page.locator("#closing-time-error")).toHaveCount(0);
    await expect(page.locator("#closing-date")).toBeFocused();

    // 2. Restore the date, clear Closing time, submit.
    await page.locator("#closing-date").fill("2030-01-01");
    await page.locator("#closing-time").fill("");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Alert "Choose a closing time." only under Closing time; focus on Closing time
    await expect(page.locator("#closing-date-error")).toHaveCount(0);
    await expect(page.locator("#closing-time-error")).toHaveText(
      "Choose a closing time.",
    );
    await expect(page.locator("#closing-time")).toBeFocused();

    // 3. Clear both and submit.
    await page.locator("#closing-date").fill("");
    await page.locator("#closing-time").fill("");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Both errors appear, focus on Closing date
    await expect(page.locator("#closing-date-error")).toHaveText(
      "Choose a closing date.",
    );
    await expect(page.locator("#closing-time-error")).toHaveText(
      "Choose a closing time.",
    );
    await expect(page.locator("#closing-date")).toBeFocused();
  });
});
