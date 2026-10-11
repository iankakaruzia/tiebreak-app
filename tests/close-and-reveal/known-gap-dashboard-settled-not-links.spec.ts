// spec: specs/07-close-and-reveal.md § 15.2
// seed: tests/seed.spec.ts
// bug: B2

import { expect, test } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme(// B2: Dashboard settled cards are not links
  "[KNOWN GAP] Dashboard settled cards are not links", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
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

    await page.goto("/dashboard");

    const settledCard = page
      .getByRole("region", { name: "Settled" })
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: poll.title }) });

    await expect(settledCard.getByRole("link")).toBeVisible();
  });
});
