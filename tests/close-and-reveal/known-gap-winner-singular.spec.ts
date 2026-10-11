// spec: specs/07-close-and-reveal.md § 15.6
// seed: tests/seed.spec.ts
// bug: B7

import { expect, test } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme(// B7: Winner card always says 'votes'
  "[KNOWN GAP] Winner card always says 'votes'", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      options: [{ label: "Tacos", votes: ["Priya"] }, "Ramen"],
    });

    await page.goto(poll.creatorPath);

    await expect(
      page
        .getByRole("region", { name: "Winning option" })
        .getByText("1 vote · won by 1"),
    ).toBeVisible();
  });
});
