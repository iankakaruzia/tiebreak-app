// spec: specs/02-dashboard.md § 3.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Poll cards", () => {
  test("Settled result line: winner, tie and no votes", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: 3 settled polls: W (Tacos 3, Ramen 1), T (Tacos 2, Ramen 2), N (no votes).
    await seedPoll({
      creatorId: creator.id,
      title: "W",
      state: "settled",
      options: [
        { label: "Tacos", votes: 3 },
        { label: "Ramen", votes: 1 },
      ],
    });
    await seedPoll({
      creatorId: creator.id,
      title: "T",
      state: "settled",
      options: [
        { label: "Tacos", votes: 2 },
        { label: "Ramen", votes: 2 },
      ],
    });
    await seedPoll({
      creatorId: creator.id,
      title: "N",
      state: "settled",
      options: ["Option A", "Option B"],
    });

    await page.goto("/dashboard");

    const settledRegion = page.getByRole("region", { name: "Settled" });

    // Find each card by its heading text
    const cardW = settledRegion
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "W" }) });
    const cardT = settledRegion
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "T" }) });
    const cardN = settledRegion
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "N" }) });

    // expect: Card W shows 'Tacos won' and '4 votes'
    await expect(cardW.getByText("Tacos won")).toBeVisible();
    await expect(cardW.getByText("4 votes")).toBeVisible();

    // expect: Card T shows 'Tied' and '4 votes'
    await expect(cardT.getByText("Tied")).toBeVisible();
    await expect(cardT.getByText("4 votes")).toBeVisible();

    // expect: Card N shows 'No votes yet' and '0 votes'
    await expect(cardN.getByText("No votes yet")).toBeVisible();
    await expect(cardN.getByText("0 votes")).toBeVisible();
  });
});
