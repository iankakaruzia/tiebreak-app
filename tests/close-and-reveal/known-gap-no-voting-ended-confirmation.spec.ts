// spec: specs/07-close-and-reveal.md § 15.4
// seed: tests/seed.spec.ts
// bug: B12/B24

import { expect, test } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme(// B12/B24: Settled creator page lacks a 'Voting ended' confirmation and keeps scaffold header
  "[KNOWN GAP] Settled creator page lacks a 'Voting ended' confirmation and keeps scaffold header", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      title: "Pizza night: what are we ordering?",
      options: [
        {
          label: "Detroit-style",
          votes: ["Priya", "Ada", "Kai"],
          suggestedBy: "Priya",
        },
        { label: "Pepperoni", votes: ["Noor", "Theo"] },
        { label: "Margherita", votes: ["Lena"] },
      ],
    });

    await page.goto(poll.creatorPath);
    await page.getByRole("button", { name: "End voting" }).click();

    await expect(page.getByText(/voting ended/i)).toBeVisible();
    await expect(page.getByRole("navigation")).toHaveCount(0);
  });
});
