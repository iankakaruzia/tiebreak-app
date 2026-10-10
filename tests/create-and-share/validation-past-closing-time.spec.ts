// spec: specs/03-create-and-share.md § 3.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Validation", () => {
  test("Closing time in the past is rejected", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new. Set Closing date to 2020-01-01.
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Past test");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");
    await page.locator("#closing-date").fill("2020-01-01");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Alerts "Choose a future closing time." under both date and time fields
    await expect(page.locator("#closing-date-error")).toHaveText(
      "Choose a future closing time.",
    );
    await expect(page.locator("#closing-time-error")).toHaveText(
      "Choose a future closing time.",
    );

    // expect: Both fields aria-invalid="true"
    await expect(page.locator("#closing-date")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.locator("#closing-time")).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    // expect: Focus is on Closing date
    await expect(page.locator("#closing-date")).toBeFocused();

    // 2. Set Closing date to a future date and submit.
    await page.locator("#closing-date").fill("2030-12-31");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Errors clear and the poll is created
    await expect(page.locator("#closing-date-error")).toHaveCount(0);
    await expect(page.locator("#closing-time-error")).toHaveCount(0);
    await expect(page.getByText("Poll created")).toBeVisible();

    // 3. Boundary: set date to today and time to one minute earlier than now.
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Past boundary");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const oneMinuteAgo = new Date(now.getTime() - 60_000);
    const pastTimeStr = `${String(oneMinuteAgo.getHours()).padStart(2, "0")}:${String(oneMinuteAgo.getMinutes()).padStart(2, "0")}`;

    await page.locator("#closing-date").fill(todayStr);
    await page.locator("#closing-time").fill(pastTimeStr);
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Same "Choose a future closing time." errors
    await expect(page.locator("#closing-date-error")).toHaveText(
      "Choose a future closing time.",
    );
    await expect(page.locator("#closing-time-error")).toHaveText(
      "Choose a future closing time.",
    );
  });
});
