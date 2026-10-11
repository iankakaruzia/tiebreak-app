// spec: specs/05-suggest-and-moderate.md § 3.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Sending a suggestion", () => {
  test("Pressing Enter in a field submits the form", async ({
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

    await dialog.getByRole("textbox", { name: "Your idea" }).fill("Pho");
    const nameInDialog = dialog.getByRole("textbox", { name: "Your name" });
    await expect(nameInDialog).toHaveValue("Riley");

    await dialog.getByRole("textbox", { name: "Your idea" }).press("Enter");

    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByText("Your suggestion “Pho” is waiting on Morgan."),
    ).toBeVisible();

    const poll2 = await seedPoll({
      suggestionsEnabled: true,
      creatorName: "Morgan",
    });
    await page.goto(poll2.votePath);
    await page.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog2 = page.getByRole("dialog", {
      name: "Suggest something else",
    });
    await expect(dialog2).toBeVisible();

    await dialog2.getByRole("textbox", { name: "Your name" }).press("Enter");

    await expect(dialog2).toBeVisible();
    await expect(page.getByText(/is waiting on Morgan\./)).toHaveCount(0);
  });
});
