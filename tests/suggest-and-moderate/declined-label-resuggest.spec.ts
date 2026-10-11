// spec: specs/05-suggest-and-moderate.md § 4.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggestion rules", () => {
  test("Declined label may be suggested again", async ({ page, seedPoll }) => {
    const poll = await seedPoll({
      options: [
        "Tacos",
        { label: "Pho", suggestedBy: "Sam", suggestionStatus: "declined" },
      ],
      suggestionsEnabled: true,
    });

    await page.goto(poll.votePath);

    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("textbox", { name: "Your idea" }).fill("Pho");
    await dialog.getByRole("textbox", { name: "Your name" }).fill("Alex");
    await dialog.getByRole("button", { name: "Send suggestion" }).click();

    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByText("Your suggestion “Pho” is waiting on Casey Tester."),
    ).toBeVisible();
  });
});
