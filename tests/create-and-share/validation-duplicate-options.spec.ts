// spec: specs/03-create-and-share.md § 3.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Validation", () => {
  test("Duplicate options are rejected case-insensitively after trimming", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Enter a title, Option 1 "Tacos", Option 2 "  tacos ". Click "Create poll".
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Dupe test");
    await page.locator("#option-0").fill("Tacos");
    await page.locator("#option-1").fill("  tacos ");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Both option fields show the alert "Options must be unique." with aria-invalid="true"
    await expect(page.locator("#option-0-error")).toHaveText(
      "Options must be unique.",
    );
    await expect(page.locator("#option-1-error")).toHaveText(
      "Options must be unique.",
    );
    await expect(page.locator("#option-0")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.locator("#option-1")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.locator("#option-0")).toHaveAttribute(
      "aria-describedby",
      "option-0-error",
    );

    // expect: Focus is on Option 1 (first duplicate)
    await expect(page.locator("#option-0")).toBeFocused();

    // 2. Change Option 2 to "Ramen" and submit.
    await page.locator("#option-1").fill("Ramen");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Errors disappear and the poll is created
    await expect(page.locator("#option-0-error")).toHaveCount(0);
    await expect(page.locator("#option-1-error")).toHaveCount(0);
    await expect(page.getByText("Poll created")).toBeVisible();

    // 3. Boundary: in a new form use three options "A", "b", "B".
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Boundary dupe");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("b");
    await page.getByRole("button", { name: "Add an option" }).click();
    await page.locator("#option-2").fill("B");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Only Option 2 and Option 3 (b and B) show "Options must be unique."; Option 1 has no error
    await expect(page.locator("#option-0-error")).toHaveCount(0);
    await expect(page.locator("#option-1-error")).toHaveText(
      "Options must be unique.",
    );
    await expect(page.locator("#option-2-error")).toHaveText(
      "Options must be unique.",
    );
  });
});
