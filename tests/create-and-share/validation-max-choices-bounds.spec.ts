// spec: specs/03-create-and-share.md § 3.6
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Validation", () => {
  test("Pick-up-to-N limit must be between 2 and the option count", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new. Fill title and two options, choose "Pick up to N".
    await page.goto("/polls/new");
    await page.locator("#poll-title").fill("Max choices test");
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");
    await page
      .getByRole("radiogroup", { name: "How many picks" })
      .locator("label", { hasText: "Pick up to N" })
      .click();

    // expect: "Maximum picks" field appears with value 2, min=2 and max=2
    const maxChoices = page.locator("#max-choices");
    await expect(maxChoices).toBeVisible();
    await expect(maxChoices).toHaveValue("2");
    await expect(maxChoices).toHaveAttribute("min", "2");
    await expect(maxChoices).toHaveAttribute("max", "2");

    // 2a. Set Maximum picks to 3 and submit.
    await maxChoices.fill("3");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Alert "The pick limit cannot exceed the options or be less than two."
    await expect(page.locator("#max-choices-error")).toHaveText(
      "The pick limit cannot exceed the options or be less than two.",
    );
    await expect(maxChoices).toHaveAttribute("aria-invalid", "true");
    await expect(maxChoices).toHaveAttribute(
      "aria-describedby",
      "max-choices-error",
    );
    await expect(maxChoices).toBeFocused();

    // 2b. Set to 1 and submit.
    await maxChoices.fill("1");
    await page.getByRole("button", { name: "Create poll" }).click();

    await expect(page.locator("#max-choices-error")).toHaveText(
      "The pick limit cannot exceed the options or be less than two.",
    );
    await expect(maxChoices).toBeFocused();

    // 2c. Clear it and submit.
    await maxChoices.fill("");
    await page.getByRole("button", { name: "Create poll" }).click();

    await expect(page.locator("#max-choices-error")).toHaveText(
      "The pick limit cannot exceed the options or be less than two.",
    );
    await expect(maxChoices).toBeFocused();

    // 3. Add a third option (max attribute becomes 3), fill it, set Maximum picks to 3 and submit.
    await page.getByRole("button", { name: "Add an option" }).click();
    await page.locator("#option-2").fill("C");

    // expect: max attribute becomes 3
    await expect(maxChoices).toHaveAttribute("max", "3");

    await maxChoices.fill("3");
    await page.getByRole("button", { name: "Create poll" }).click();

    // expect: Error clears and the poll is created
    await expect(page.locator("#max-choices-error")).toHaveCount(0);
    await expect(page.getByText("Poll created")).toBeVisible();
  });
});
