// spec: specs/06-live-race.md § 3.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Ties and zero states", () => {
  test("Zero-vote options are not described as tied", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 3 },
        { label: "Ramen", votes: 0 },
        { label: "Burgers", votes: 0 },
      ],
    });

    await page.goto(poll.creatorPath);

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const packRegion = page.getByRole("region", { name: "Other options" });

    await expect(leaderCard.getByText("In the lead")).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Tacos" }),
    ).toBeVisible();
    await expect(leaderCard.getByText("100%")).toBeVisible();
    await expect(
      leaderCard.getByText("3 of 3 votes · ahead by 3"),
    ).toBeVisible();

    await expect(
      page.getByText("3 votes in — Tacos is pulling ahead"),
    ).toBeVisible();

    const packItems = packRegion.getByRole("listitem");
    const ramenRow = packItems.filter({ hasText: /^Ramen/ });
    const burgersRow = packItems.filter({ hasText: /^Burgers/ });

    await expect(ramenRow.getByText("0%")).toBeVisible();
    await expect(ramenRow.getByText("0 votes")).toBeVisible();
    await expect(burgersRow.getByText("0%")).toBeVisible();
    await expect(burgersRow.getByText("0 votes")).toBeVisible();

    const ramenBarWidth = await ramenRow
      .locator("[data-bar]")
      .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width));
    expect(ramenBarWidth).toBeCloseTo(0, 1);

    await expect(ramenRow.getByText(/Tied with/i)).toHaveCount(0);
    await expect(burgersRow.getByText(/Tied with/i)).toHaveCount(0);

    await expect(page.getByText("Tied for the lead")).toHaveCount(0);
  });
});
