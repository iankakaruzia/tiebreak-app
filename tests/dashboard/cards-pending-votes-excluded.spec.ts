// spec: specs/02-dashboard.md § 3.7
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Poll cards", () => {
  test("Votes on pending options are not counted", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: 1 open poll with Tacos 2 votes, Ramen 1 vote, and a pending 'Sushi' with 4 votes.
    await seedPoll({
      creatorId: creator.id,
      title: "Open with pending",
      closesInMs: HOUR,
      options: [
        { label: "Tacos", votes: 2 },
        { label: "Ramen", votes: 1 },
        {
          label: "Sushi",
          suggestedBy: "Ada",
          suggestionStatus: "pending",
          votes: 4,
        },
      ],
    });

    await page.goto("/dashboard");

    // expect: Card shows '3 votes' (not '7 votes')
    const needsYou = page.getByRole("region", { name: "Needs you" });
    await expect(needsYou.getByText("3 votes")).toBeVisible();
    await expect(needsYou.getByText("7 votes")).toHaveCount(0);

    // expect: Badge '1 suggestion waiting' is shown
    await expect(needsYou.getByText("1 suggestion waiting")).toBeVisible();

    // Boundary fixture: settled poll where only a pending option has votes.
    await seedPoll({
      creatorId: creator.id,
      title: "Settled pending only",
      state: "settled",
      options: [
        {
          label: "Ghost",
          suggestedBy: "Kai",
          suggestionStatus: "pending",
          votes: 5,
        },
      ],
    });

    await page.reload();

    // expect: Settled card shows 'No votes yet' and '0 votes'
    const settledRegion = page.getByRole("region", { name: "Settled" });
    const settledCard = settledRegion.getByRole("article").filter({
      has: page.getByRole("heading", { name: "Settled pending only" }),
    });
    await expect(settledCard.getByText("No votes yet")).toBeVisible();
    await expect(settledCard.getByText("0 votes")).toBeVisible();
  });
});
