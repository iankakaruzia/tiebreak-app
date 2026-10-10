// spec: specs/03-create-and-share.md § 1.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Happy path", () => {
  test("Whole create flow completes with only the required fields", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new.
    // Fill only the title and the two options; do not touch date, time, mode or the switch.
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Minimal poll");
    await page.locator("#option-0").fill("Option A");
    await page.locator("#option-1").fill("Option B");

    // expect: No other field is required; the form shows no validation errors before submit
    await expect(page.locator("#main-content").getByRole("alert")).toHaveCount(
      0,
    );

    // 2. Press Enter while focus is in Option 2 (native form submit).
    await page.locator("#option-1").press("Enter");

    // expect: Form submits and the "Poll created" share step appears
    await expect(page.getByText("Poll created")).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "Minimal poll" }),
    ).toBeVisible();
  });
});
