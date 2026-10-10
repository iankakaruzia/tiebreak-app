// spec: specs/03-create-and-share.md § 5.5
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

// Use UTC so the closing time sentence is deterministic regardless of CI timezone.
test.use({ timezoneId: "UTC" });

test.describe("Share step", () => {
  test("Closing time sentence reflects a custom date and time", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new.
    // Fill valid fields, set Closing date 2030-06-15 and Closing time 08:30 and create.
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Custom closing test");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");
    await page.locator("#closing-date").fill("2030-06-15");
    await page.locator("#closing-time").fill("08:30");
    await page.getByRole("button", { name: "Create poll" }).click();

    await expect(page.getByText("Poll created")).toBeVisible();

    // expect: "Voting closes June 15, 2030 at 8:30 AM. Anyone with the link can vote — no account needed."
    await expect(
      page.getByText(
        "Voting closes June 15, 2030 at 8:30 AM. Anyone with the link can vote — no account needed.",
      ),
    ).toBeVisible();
  });
});
