// spec: specs/07-close-and-reveal.md § 15.1
// seed: tests/seed.spec.ts
// bug: B10

import { expect, test } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme(// B10: Long backer lists are not summarised
  "[KNOWN GAP] Long backer lists are not summarised", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada", "Kai", "Noor", "Theo"] },
        { label: "Ramen", votes: ["Lena"] },
      ],
    });

    await page.goto(poll.creatorPath);

    await expect(page.getByText(/\+ 2 more/)).toBeVisible();
  });
});
