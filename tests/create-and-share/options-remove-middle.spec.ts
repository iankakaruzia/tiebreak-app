import { expect, test } from "../fixtures";

test.describe("Options list", () => {
  test("Removing a middle option keeps the other values and relabels", async ({
    page,
    creator: _creator,
  }) => {
    await page.goto("/polls/new");

    const addButton = page.getByRole("button", { name: "Add an option" });
    for (let i = 0; i < 8; i++) {
      await addButton.click();
    }

    for (let i = 0; i < 10; i++) {
      await page.locator(`#option-${i}`).fill(`O${i}`);
    }

    for (let i = 0; i < 10; i++) {
      await expect(page.locator(`#option-${i}`)).toHaveValue(`O${i}`);
    }

    await page
      .getByRole("button", { name: "Remove option 5", exact: true })
      .click();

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

    for (let i = 1; i <= 9; i++) {
      await expect(
        page.getByRole("textbox", { name: `Option ${i}` }),
      ).toBeVisible();
    }
    await expect(page.getByRole("textbox", { name: "Option 10" })).toHaveCount(
      0,
    );
    await expect(page.getByText("9 of 10 · minimum 2")).toBeVisible();

    for (let i = 9; i >= 3; i--) {
      await page
        .getByRole("button", { name: `Remove option ${i}`, exact: true })
        .click();
    }

    await expect(page.getByText("2 of 10 · minimum 2")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Remove option 1" }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Remove option 2" }),
    ).toBeDisabled();
  });
});
