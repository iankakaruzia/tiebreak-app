// spec: specs/03-create-and-share.md § 2.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Options list", () => {
  test("Removing a middle option keeps the other values and relabels", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new. Add options until there are 10 and fill them O0..O9.
    await page.goto("/polls/new");

    const addButton = page.getByRole("button", { name: "Add an option" });
    for (let i = 0; i < 8; i++) {
      await addButton.click();
    }

    // Fill all 10 options with O0..O9
    for (let i = 0; i < 10; i++) {
      await page.locator(`#option-${i}`).fill(`O${i}`);
    }

    // expect: Ten inputs hold O0..O9
    for (let i = 0; i < 10; i++) {
      await expect(page.locator(`#option-${i}`)).toHaveValue(`O${i}`);
    }

    // 2. Click "Remove option 5" (the value O4, index 4).
    await page
      .getByRole("button", { name: "Remove option 5", exact: true })
      .click();

    // expect: Nine inputs remain with values O0,O1,O2,O3,O5,O6,O7,O8,O9 in that order
    const expectedValues = [
      "O0",
      "O1",
      "O2",
      "O3",
      "O5",
      "O6",
      "O7",
      "O8",
      "O9",
    ];
    for (let i = 0; i < 9; i++) {
      const expectedValue = expectedValues[i];
      if (!expectedValue) {
        throw new Error(`Missing expected value for option ${i + 1}`);
      }
      await expect(page.locator(`#option-${i}`)).toHaveValue(expectedValue);
    }

    // expect: Labels are renumbered Option 1..Option 9; counter "9 of 10 · minimum 2"
    for (let i = 1; i <= 9; i++) {
      await expect(
        page.getByRole("textbox", { name: `Option ${i}` }),
      ).toBeVisible();
    }
    await expect(page.getByRole("textbox", { name: "Option 10" })).toHaveCount(
      0,
    );
    await expect(page.getByText("9 of 10 · minimum 2")).toBeVisible();

    // 3. Remove options until two remain.
    for (let i = 9; i >= 3; i--) {
      await page
        .getByRole("button", { name: `Remove option ${i}`, exact: true })
        .click();
    }

    // expect: Counter "2 of 10 · minimum 2" and both remove buttons are disabled
    await expect(page.getByText("2 of 10 · minimum 2")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Remove option 1" }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Remove option 2" }),
    ).toBeDisabled();
  });
});
