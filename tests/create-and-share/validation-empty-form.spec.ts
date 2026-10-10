// spec: specs/03-create-and-share.md § 3.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Validation", () => {
  test("Submitting an empty form shows errors and focuses the title", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new. Click "Create poll" with everything empty.
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("");
    await page.locator("#option-0").fill("");
    await page.locator("#option-1").fill("");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Alert "Add a question first." (id poll-title-error) under the title
    const titleError = page.locator("#poll-title-error");
    await expect(titleError).toBeVisible();
    await expect(titleError).toHaveText("Add a question first.");
    await expect(titleError).toHaveAttribute("role", "alert");

    // expect: Alerts "Add an option." under Option 1 and under Option 2
    const option0Error = page.locator("#option-0-error");
    const option1Error = page.locator("#option-1-error");
    await expect(option0Error).toBeVisible();
    await expect(option0Error).toHaveText("Add an option.");
    await expect(option1Error).toBeVisible();
    await expect(option1Error).toHaveText("Add an option.");

    // expect: #poll-title, #option-0 and #option-1 have aria-invalid="true"
    await expect(page.locator("#poll-title")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.locator("#option-0")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.locator("#option-1")).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    // expect: aria-describedby pointing to error ids
    await expect(page.locator("#poll-title")).toHaveAttribute(
      "aria-describedby",
      "poll-title-error",
    );
    await expect(page.locator("#option-0")).toHaveAttribute(
      "aria-describedby",
      "option-0-error",
    );
    await expect(page.locator("#option-1")).toHaveAttribute(
      "aria-describedby",
      "option-1-error",
    );

    // expect: date/time fields are not invalid
    await expect(page.locator("#closing-date")).not.toHaveAttribute(
      "aria-invalid",
    );
    await expect(page.locator("#closing-time")).not.toHaveAttribute(
      "aria-invalid",
    );

    // expect: Focus is on #poll-title (the first invalid field)
    await expect(page.locator("#poll-title")).toBeFocused();
  });
});
