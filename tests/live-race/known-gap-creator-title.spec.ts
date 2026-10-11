// spec: specs/06-live-race.md § 11.2
// seed: tests/seed.spec.ts
// bug: B26

import { expect, test } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme("[KNOWN GAP] Creator page browser title names the poll", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      title: "Pizza night: what are we ordering?",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.goto(poll.creatorPath);

    await expect(page).toHaveTitle(
      "Pizza night: what are we ordering? · Tiebreak",
    );
  });
});
