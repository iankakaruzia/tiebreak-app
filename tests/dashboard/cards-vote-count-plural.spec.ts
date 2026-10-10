// spec: specs/02-dashboard.md § 3.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

test.describe("Poll cards", () => {
  test("Vote count singular and plural", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: open polls with 0, 1 and 2 votes (closing in 1h, 5h, 2 days)
    // and settled polls with 1 and 2 votes.
    await seedPoll({
      creatorId: creator.id,
      closesInMs: HOUR,
      options: ["A", "B"],
    });
    await seedPoll({
      creatorId: creator.id,
      closesInMs: 5 * HOUR,
      options: [{ label: "A", votes: 1 }],
    });
    await seedPoll({
      creatorId: creator.id,
      closesInMs: 2 * DAY,
      options: [
        { label: "A", votes: 1 },
        { label: "B", votes: 1 },
      ],
    });
    await seedPoll({
      creatorId: creator.id,
      state: "settled",
      options: [{ label: "A", votes: 1 }],
    });
    await seedPoll({
      creatorId: creator.id,
      state: "settled",
      options: [
        { label: "A", votes: 1 },
        { label: "B", votes: 1 },
      ],
    });

    await page.goto("/dashboard");

    // expect: Texts '0 votes', '1 vote' and '2 votes' appear on open cards
    // The three open cards are: featured (1h, 0 votes), still open cards (5h 1 vote, 2d 2 votes)
    await expect(page.getByText("0 votes")).toBeVisible();
    await expect(page.getByText("1 vote").first()).toBeVisible();
    await expect(page.getByText("2 votes").first()).toBeVisible();

    // expect: Settled cards show '1 vote' (not '1 votes') and '2 votes'
    const settledRegion = page.getByRole("region", { name: "Settled" });
    await expect(settledRegion.getByText("1 vote")).toBeVisible();
    await expect(settledRegion.getByText("2 votes")).toBeVisible();

    // Confirm '1 votes' (invalid plural) is absent everywhere
    await expect(page.getByText("1 votes", { exact: true })).toHaveCount(0);
  });
});
