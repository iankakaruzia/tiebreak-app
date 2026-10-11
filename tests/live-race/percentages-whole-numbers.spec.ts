// spec: specs/06-live-race.md § 1.5
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Leader and tally", () => {
  test("Percentages are whole numbers from distinct voters", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll1 = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 4 },
        { label: "Ramen", votes: 3 },
        { label: "Burgers", votes: 1 },
      ],
    });

    await page.goto(poll1.creatorPath);

    const leaderCard1 = page.getByRole("region", { name: "Leading option" });
    const pack1 = page.getByRole("region", { name: "Other options" });

    await expect(leaderCard1.getByText("50%")).toBeVisible();
    await expect(
      leaderCard1.getByText("4 of 8 votes · ahead by 1"),
    ).toBeVisible();

    const ramenRow1 = pack1.getByRole("listitem").filter({ hasText: "Ramen" });
    await expect(ramenRow1.getByText("38%")).toBeVisible();
    await expect(ramenRow1.getByText("3 votes")).toBeVisible();

    const burgersRow1 = pack1
      .getByRole("listitem")
      .filter({ hasText: "Burgers" });
    await expect(burgersRow1.getByText("13%")).toBeVisible();
    await expect(burgersRow1.getByText("1 vote")).toBeVisible();

    const bodyText = await page.locator("body").innerText();
    const percentMatches = bodyText.match(/[\d.]+%/g) ?? [];
    for (const pct of percentMatches) {
      expect(pct).not.toMatch(/\./);
    }

    const poll2 = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 5 },
        { label: "Ramen", votes: 1 },
        { label: "Burgers", votes: 1 },
      ],
    });

    await page.goto(poll2.creatorPath);

    const leaderCard2 = page.getByRole("region", { name: "Leading option" });
    const pack2 = page.getByRole("region", { name: "Other options" });

    await expect(leaderCard2.getByText("71%")).toBeVisible();

    const ramenRow2 = pack2.getByRole("listitem").filter({ hasText: "Ramen" });
    await expect(
      ramenRow2.getByText("14%", { exact: true }).first(),
    ).toBeVisible();
    await expect(
      ramenRow2.getByText("1 vote", { exact: true }).first(),
    ).toBeVisible();

    const burgersRow2 = pack2
      .getByRole("listitem")
      .filter({ hasText: "Burgers" });
    await expect(
      burgersRow2.getByText("14%", { exact: true }).first(),
    ).toBeVisible();
    await expect(
      burgersRow2.getByText("1 vote", { exact: true }).first(),
    ).toBeVisible();

    await expect(page.getByText("7 votes in")).toBeVisible();
  });
});
