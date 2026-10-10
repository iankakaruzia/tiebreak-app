// spec: specs/02-dashboard.md § 5.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Lifecycle on read", () => {
  test("Only expired polls leave no Needs you section", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 2 polls in state 'expired', one with no votes.
    await seedPoll({
      creatorId: creator.id,
      title: "Expired With Votes",
      state: "expired",
      options: [{ label: "Tacos", votes: 2 }],
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Expired No Votes",
      state: "expired",
      options: ["Option A"],
    });

    await page.goto("/dashboard");

    // expect: Counts line reads '0 open · 2 settled'
    await expect(page.getByText("0 open · 2 settled")).toBeVisible();

    // expect: No 'Needs you' section
    await expect(page.getByRole("region", { name: "Needs you" })).toHaveCount(
      0,
    );

    // expect: Cards show their results, one is 'No votes yet'
    const settledRegion = page.getByRole("region", { name: "Settled" });
    await expect(settledRegion.getByRole("article")).toHaveCount(2);
    await expect(settledRegion.getByText("No votes yet")).toBeVisible();
  });
});
