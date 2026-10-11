// spec: specs/05-suggest-and-moderate.md § 7.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Decline and undo", () => {
  test("Undo restores the suggestion and focuses it", async ({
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
      ],
    });

    await page.goto(poll.creatorPath);

    const samCard = page.getByRole("region", { name: "Suggestion from Sam" });
    await expect(samCard).toBeVisible();

    await samCard.getByRole("button", { name: "Not this time" }).click();

    const receipt = page.getByRole("group", { name: "Declined suggestion" });
    await expect(receipt).toBeVisible();

    await receipt.getByRole("button", { name: "Undo" }).click();

    await expect(receipt).toHaveCount(0);
    await expect(
      page.getByRole("region", { name: "Suggestion from Sam" }),
    ).toBeVisible();

    await expect(
      page.getByRole("status").filter({
        hasText: /suggestion restored.*it is waiting on you again\./i,
      }),
    ).toBeVisible();

    const restoredCard = page.getByRole("region", {
      name: "Suggestion from Sam",
    });
    await expect(restoredCard).toBeFocused();
  });
});
