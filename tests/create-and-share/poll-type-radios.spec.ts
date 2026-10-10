// spec: specs/03-create-and-share.md § 4.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Poll type and suggestions", () => {
  test("Poll type radios are keyboard operable and Maximum picks appears only for Pick up to N", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new.
    await page.goto("/polls/new");

    // expect: "One vote each" is checked; no "Maximum picks" field exists
    await expect(
      page.getByRole("radio", { name: "One vote each" }),
    ).toBeChecked();
    await expect(
      page.getByRole("radio", { name: "Pick up to N" }),
    ).not.toBeChecked();
    await expect(page.locator("#max-choices")).toHaveCount(0);

    // expect: Both radios exist in a group labelled "How many picks"
    const group = page.getByRole("radiogroup", { name: "How many picks" });
    await expect(
      group.getByRole("radio", { name: "One vote each" }),
    ).toHaveCount(1);
    await expect(
      group.getByRole("radio", { name: "Pick up to N" }),
    ).toHaveCount(1);

    // 2. Focus the radio group with keyboard and press ArrowDown to select "Pick up to N".
    await page.getByRole("radio", { name: "One vote each" }).focus();
    await page.keyboard.press("ArrowDown");

    // expect: "Pick up to N" is checked; "Maximum picks" spinbutton appears with min=2, max=2
    await expect(
      page.getByRole("radio", { name: "Pick up to N" }),
    ).toBeChecked();
    const maxChoices = page.locator("#max-choices");
    await expect(maxChoices).toBeVisible();
    await expect(maxChoices).toHaveAttribute("min", "2");
    await expect(maxChoices).toHaveAttribute("max", "2");

    // 3. Add options and verify max follows the count (e.g. 5 options gives max=5).
    await page.locator("#option-0").fill("A");
    await page.locator("#option-1").fill("B");
    for (let i = 2; i < 5; i++) {
      await page.getByRole("button", { name: "Add an option" }).click();
      await page.locator(`#option-${i}`).fill(`Option${i + 1}`);
    }

    // expect: max attribute reflects option count (5)
    await expect(maxChoices).toHaveAttribute("max", "5");

    // Switch back to "One vote each" with ArrowUp.
    await page.getByRole("radio", { name: "Pick up to N" }).focus();
    await page.keyboard.press("ArrowUp");

    // expect: Maximum picks disappears
    await expect(page.locator("#max-choices")).toHaveCount(0);
    await expect(
      page.getByRole("radio", { name: "One vote each" }),
    ).toBeChecked();
  });
});
