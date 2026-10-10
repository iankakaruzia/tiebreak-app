// spec: specs/03-create-and-share.md § 2.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Options list", () => {
  test("Options list starts with two options and a counter", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new. Inspect the Options group.
    await page.goto("/polls/new");

    // expect: Exactly two text inputs labelled "Option 1" and "Option 2" (visually hidden labels)
    await expect(page.getByRole("textbox", { name: "Option 1" })).toHaveCount(
      1,
    );
    await expect(page.getByRole("textbox", { name: "Option 2" })).toHaveCount(
      1,
    );
    await expect(page.getByRole("textbox", { name: "Option 3" })).toHaveCount(
      0,
    );

    // expect: Counter text "2 of 10 · minimum 2"
    await expect(page.getByText("2 of 10 · minimum 2")).toBeVisible();

    // expect: Both remove buttons are disabled; "Add an option" is enabled
    await expect(
      page.getByRole("button", { name: "Remove option 1" }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Remove option 2" }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Add an option" }),
    ).toBeEnabled();
  });
});
