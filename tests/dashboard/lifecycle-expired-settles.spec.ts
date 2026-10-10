// spec: specs/02-dashboard.md § 5.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Lifecycle on read", () => {
  test("Expired open poll is settled on load with its result", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: 1 poll in state 'expired' (Tacos 3 votes, Ramen 1) and 1 open poll closing in 1h.
    const expiredPoll = await seedPoll({
      creatorId: creator.id,
      title: "Expired Poll",
      state: "expired",
      options: [
        { label: "Tacos", votes: 3 },
        { label: "Ramen", votes: 1 },
      ],
    });
    const openPoll = await seedPoll({
      creatorId: creator.id,
      title: "Still Open",
      closesInMs: HOUR,
    });

    await page.goto("/dashboard");

    // expect: Counts line reads '1 open · 1 settled'
    await expect(page.getByText("1 open · 1 settled")).toBeVisible();

    // expect: Expired poll appears under 'Settled' with 'Settled' pill, 'Tacos won' and '4 votes'
    const settledRegion = page.getByRole("region", { name: "Settled" });
    const expiredCard = settledRegion
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: expiredPoll.title }) });
    await expect(expiredCard.getByText("Settled")).toBeVisible();
    await expect(expiredCard.getByText("Tacos won")).toBeVisible();
    await expect(expiredCard.getByText("4 votes")).toBeVisible();

    // expect: Open poll is the featured 'Needs you' card
    const needsYou = page.getByRole("region", { name: "Needs you" });
    await expect(
      needsYou.getByRole("heading", { name: openPoll.title }),
    ).toBeVisible();

    // expect: Expired poll is not under 'Needs you' or 'Still open'
    await expect(
      needsYou.getByRole("heading", { name: expiredPoll.title }),
    ).toHaveCount(0);
    await expect(
      page
        .getByRole("region", { name: "Still open" })
        .getByRole("heading", { name: expiredPoll.title }),
    ).toHaveCount(0);

    // Reload the page.
    await page.reload();

    // expect: Result is unchanged (settling persisted)
    await expect(page.getByText("1 open · 1 settled")).toBeVisible();
    await expect(expiredCard.getByText("Tacos won")).toBeVisible();
  });
});
