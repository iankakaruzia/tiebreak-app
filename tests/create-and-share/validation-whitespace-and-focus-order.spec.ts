// spec: specs/03-create-and-share.md § 3.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Validation", () => {
  test("Whitespace-only title and options count as empty, and focus follows the first invalid field", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Enter "   " as the title, "A" in Option 1 and "   " in Option 2. Click "Create poll".
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("   ");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("   ");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: "Add a question first." under the title and "Add an option." under Option 2 only; focus on title
    await expect(page.locator("#poll-title-error")).toHaveText(
      "Add a question first.",
    );
    await expect(page.locator("#option-0-error")).toHaveCount(0);
    await expect(page.locator("#option-1-error")).toHaveText("Add an option.");
    await expect(page.locator("#poll-title")).toBeFocused();

    // 2. Enter a valid title and submit again.
    await page.locator("#poll-title").fill("Valid title");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Title error is gone; focus moves to Option 2 (#option-1)
    await expect(page.locator("#poll-title-error")).toHaveCount(0);
    await expect(page.locator("#poll-title")).not.toHaveAttribute(
      "aria-invalid",
    );
    await expect(page.locator("#option-1")).toBeFocused();

    // 3. Fill Option 2 with "B" and submit.
    await page.locator("#option-1").fill("B");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: All errors are cleared and the share step appears
    await expect(page.locator("#main-content").getByRole("alert")).toHaveCount(
      0,
    );
    await expect(page.getByText("Poll created")).toBeVisible();
  });
});
