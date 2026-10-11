// spec: specs/06-live-race.md § 4.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggested options", () => {
  test("An approved suggestion with no votes appears in the pack at 0 votes", async ({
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
        {
          label: "Garden salad",
          suggestedBy: "Sam",
          suggestionStatus: "approved",
          votes: 0,
        },
      ],
    });

    await page.goto(poll.creatorPath);

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const packRegion = page.getByRole("region", { name: "Other options" });
    const packItems = packRegion.getByRole("listitem");

    await expect(packItems).toHaveCount(2);

    const pepperoniRow = packItems.nth(0);
    await expect(pepperoniRow.getByText("Pepperoni")).toBeVisible();
    await expect(pepperoniRow.getByText("40%")).toBeVisible();
    await expect(pepperoniRow.getByText("2 votes")).toBeVisible();

    const gardenRow = packItems.nth(1);
    await expect(gardenRow.getByText("Garden salad")).toBeVisible();
    await expect(gardenRow.getByText("0%")).toBeVisible();
    await expect(gardenRow.getByText("0 votes")).toBeVisible();
    await expect(gardenRow.getByText("Suggested by Sam")).toBeVisible();

    const gardenBarWidth = await gardenRow
      .locator("[data-bar]")
      .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width));
    expect(gardenBarWidth).toBeCloseTo(0, 1);

    await expect(
      leaderCard.getByText("3 of 5 votes · ahead by 1"),
    ).toBeVisible();
    await expect(page.getByText("5 votes in")).toBeVisible();

    await expect(gardenRow.getByText(/Tied with/i)).toHaveCount(0);
  });
});
