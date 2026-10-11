// spec: specs/05-suggest-and-moderate.md § 6.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Approve", () => {
  test("Dashboard pending count drops after approval", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      options: [
        "Tacos",
        "Ramen",
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.goto("/dashboard");

    await expect(page.getByText(/1 suggestion waiting/i)).toBeVisible();

    await page.goto(poll.creatorPath);

    const samCard = page.getByRole("region", { name: "Suggestion from Sam" });
    await expect(samCard).toBeVisible();
    await samCard.getByRole("button", { name: "Add it" }).click();
    await expect(samCard).toHaveCount(0);

    await page.goto("/dashboard");

    await expect(page.getByText(/1 suggestion waiting/i)).toHaveCount(0);
  });
});
