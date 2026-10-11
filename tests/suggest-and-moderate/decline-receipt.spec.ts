// spec: specs/05-suggest-and-moderate.md § 7.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Decline and undo", () => {
  test("Not this time shows a receipt with Undo and leaves the ballot unchanged", async ({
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
    await expect(
      receipt.getByText(
        "Sam’s suggestion declined. Nothing changed on the ballot.",
      ),
    ).toBeVisible();
    await expect(receipt.getByRole("button", { name: "Undo" })).toBeVisible();

    await expect(
      page.getByRole("status").filter({
        hasText: /suggestion declined.*nothing changed on the ballot/i,
      }),
    ).toBeVisible();

    const declineReceiptEl = page.locator("#decline-receipt");
    await expect(declineReceiptEl).toBeFocused();

    const race = page.getByRole("region", { name: /the race/i });
    await expect(race.getByText("Just order salads")).toHaveCount(0);
  });
});
