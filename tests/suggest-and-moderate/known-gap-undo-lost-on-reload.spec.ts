// spec: specs/05-suggest-and-moderate.md § 7.5
// seed: tests/seed.spec.ts
// bug: B8

import { expect, test } from "../fixtures";

test.describe("Decline and undo", () => {
  test.fixme(// B8: Declining a suggestion cannot be undone after a reload
  "[KNOWN GAP] Declining is not recoverable after reload", async ({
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

    await page.reload();

    await expect(
      page.getByRole("region", { name: "Suggestion from Sam" }),
    ).toHaveCount(0);

    await expect(
      page.getByRole("group", { name: "Declined suggestion" }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);

    await expect(page.getByText("Just order salads")).toHaveCount(0);

    await page.goto("/dashboard");
    await page.goto(poll.creatorPath);
    await expect(
      page.getByRole("group", { name: "Declined suggestion" }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
  });
});
