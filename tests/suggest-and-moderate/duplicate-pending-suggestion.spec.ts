// spec: specs/05-suggest-and-moderate.md § 4.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggestion rules", () => {
  test("Duplicate of another voter's pending suggestion is rejected", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      options: [
        "Tacos",
        { label: "Pho", suggestedBy: "Sam", suggestionStatus: "pending" },
      ],
      suggestionsEnabled: true,
    });

    await page.goto(poll.votePath);

    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("textbox", { name: "Your idea" }).fill(" pho ");
    await dialog.getByRole("textbox", { name: "Your name" }).fill("Casey");
    await dialog.getByRole("button", { name: "Send suggestion" }).click();

    await expect(
      dialog.getByRole("alert").filter({
        hasText: "That one is already on the ballot.",
      }),
    ).toBeVisible();
    await expect(dialog).toBeVisible();
  });
});
