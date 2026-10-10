// spec: specs/03-create-and-share.md § 2.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Options list", () => {
  test("Add options up to ten then Add is disabled", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new. Click "Add an option" 8 times.
    await page.goto("/polls/new");

    const addButton = page.getByRole("button", { name: "Add an option" });

    for (let count = 3; count <= 10; count++) {
      await addButton.click();

      // expect: Counter reads "N of 10 · minimum 2" after each click
      await expect(page.getByText(`${count} of 10 · minimum 2`)).toBeVisible();

      // expect: Inputs labelled "Option 1" through "Option N"
      await expect(
        page.getByRole("textbox", { name: `Option ${count}` }),
      ).toBeVisible();

      // expect: Remove button for new option exists
      await expect(
        page.getByRole("button", {
          name: `Remove option ${count}`,
          exact: true,
        }),
      ).toBeVisible();
    }

    // expect: At 10 options "Add an option" is disabled
    await expect(addButton).toBeDisabled();

    // expect: All remove buttons are enabled at 10 options
    for (let i = 1; i <= 10; i++) {
      await expect(
        page.getByRole("button", {
          name: `Remove option ${i}`,
          exact: true,
        }),
      ).toBeEnabled();
    }

    // 2. Click "Remove option 10".
    await page
      .getByRole("button", { name: "Remove option 10", exact: true })
      .click();

    // expect: Counter reads "9 of 10 · minimum 2" and "Add an option" is enabled again
    await expect(page.getByText("9 of 10 · minimum 2")).toBeVisible();
    await expect(addButton).toBeEnabled();
  });
});
