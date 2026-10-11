// spec: specs/05-suggest-and-moderate.md § 6.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Approve", () => {
  test("Approving with several pending moves focus to the next card", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      options: [
        "Detroit-style",
        "Pepperoni",
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
        {
          label: "Hawaiian",
          suggestedBy: "Riley",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.goto(poll.creatorPath);

    const samCard = page.getByRole("region", { name: "Suggestion from Sam" });
    const rileyCard = page.getByRole("region", {
      name: "Suggestion from Riley",
    });
    await expect(samCard).toBeVisible();
    await expect(rileyCard).toBeVisible();

    const rileyOptionId = poll.optionIds.Hawaiian;
    const rileyCardSection = page.locator(`#pending-${rileyOptionId}`);

    await samCard.getByRole("button", { name: "Add it" }).click();

    await expect(samCard).toHaveCount(0);

    await expect(rileyCardSection).toBeFocused({ timeout: 5000 });

    await expect(
      page.getByRole("status").filter({
        hasText: /just order salads added to the ballot with 0 votes/i,
      }),
    ).toBeVisible();
  });
});
