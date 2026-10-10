// spec: specs/02-dashboard.md § 3.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Poll cards", () => {
  test("Open and settled cards are distinguishable by text, not colour", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: 2 open polls closing in 1h and 5h, 1 settled poll (Tacos 3 votes, Ramen 1).
    await seedPoll({ creatorId: creator.id, closesInMs: HOUR });
    await seedPoll({ creatorId: creator.id, closesInMs: 5 * HOUR });
    await seedPoll({
      creatorId: creator.id,
      title: "Settled Poll",
      state: "settled",
      options: [
        { label: "Tacos", votes: 3 },
        { label: "Ramen", votes: 1 },
      ],
    });

    await page.goto("/dashboard");

    // expect: Featured and Still open cards each show an 'Open' pill
    const needsYouArticle = page
      .getByRole("region", { name: "Needs you" })
      .getByRole("article");
    await expect(needsYouArticle.getByText("Open")).toBeVisible();

    const stillOpenCard = page
      .getByRole("region", { name: "Still open" })
      .getByRole("article");
    await expect(stillOpenCard.getByText("Open")).toBeVisible();

    // expect: Settled card shows a 'Settled' pill, the line 'Tacos won' and '4 votes'
    const settledRegion = page.getByRole("region", { name: "Settled" });
    const settledCard = settledRegion.getByRole("article");
    await expect(
      settledCard.getByText("Settled", { exact: true }),
    ).toBeVisible();
    await expect(settledCard.getByText("Tacos won")).toBeVisible();
    await expect(settledCard.getByText("4 votes")).toBeVisible();

    // expect: Settled card has no 'Open' pill and no closing label
    await expect(settledCard.getByText("Open")).toHaveCount(0);
    await expect(settledCard.getByText(/Closes /)).toHaveCount(0);

    // expect: Open cards show a 'Closes ...' label and no result line
    await expect(needsYouArticle.getByText(/Closes /)).toBeVisible();
    await expect(needsYouArticle.getByText(/ won$/)).toHaveCount(0);
  });
});
