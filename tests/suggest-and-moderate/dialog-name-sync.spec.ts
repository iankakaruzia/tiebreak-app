// spec: specs/05-suggest-and-moderate.md § 2.6
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggest dialog", () => {
  test("Name is prefilled from the ballot and edits flow back", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      suggestionsEnabled: true,
      creatorName: "Morgan",
    });

    await page.goto(poll.votePath);

    await page.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();

    const dialogNameInput = dialog.getByRole("textbox", { name: "Your name" });
    await expect(dialogNameInput).toHaveValue("Riley");

    await dialogNameInput.fill("Riley B");
    await dialog.getByRole("button", { name: "Cancel" }).click();

    await expect(page.getByRole("textbox", { name: "Your name" })).toHaveValue(
      "Riley B",
    );
  });
});
