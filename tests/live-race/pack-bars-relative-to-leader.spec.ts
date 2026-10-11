// spec: specs/06-live-race.md § 2.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { getVoterToken } from "./helpers";

test.describe("Pack", () => {
  test("Pack bars are sized relative to the leader, not to the total", async ({
    page,
    creator,
    seedPoll,
    asVoter,
  }) => {
    const poll1 = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 5 },
        { label: "Ramen", votes: 3 },
        { label: "Burgers", votes: 2 },
        { label: "Sushi", votes: 1 },
        { label: "Pho", votes: 0 },
      ],
    });

    await page.goto(poll1.creatorPath);

    const packRegion1 = page.getByRole("region", { name: "Other options" });

    const getBarWidth = async (row: ReturnType<typeof packRegion1.getByRole>) =>
      row
        .locator("[data-bar]")
        .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width));

    const ramenRow1 = packRegion1
      .getByRole("listitem")
      .filter({ hasText: /^Ramen/ });
    const burgersRow1 = packRegion1
      .getByRole("listitem")
      .filter({ hasText: /^Burgers/ });
    const sushiRow1 = packRegion1
      .getByRole("listitem")
      .filter({ hasText: /^Sushi/ });
    const phoRow1 = packRegion1
      .getByRole("listitem")
      .filter({ hasText: /^Pho/ });

    await expect(ramenRow1.locator("[data-bar]")).toBeVisible();
    expect(await getBarWidth(ramenRow1)).toBeCloseTo(60, 1);
    expect(await getBarWidth(burgersRow1)).toBeCloseTo(40, 1);
    expect(await getBarWidth(sushiRow1)).toBeCloseTo(20, 1);
    expect(await getBarWidth(phoRow1)).toBeCloseTo(0, 1);

    const ramenBarWidth = await getBarWidth(ramenRow1);
    expect(ramenBarWidth).not.toBeCloseTo(27, 1);

    const allBars = packRegion1.locator("[data-bar]");
    const allBarWidths = await allBars.evaluateAll((els) =>
      els.map((el) => Number.parseFloat((el as HTMLElement).style.width)),
    );
    for (const w of allBarWidths) {
      expect(w).toBeLessThan(100);
    }

    const poll2 = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 10 },
        { label: "Ramen", votes: 1 },
      ],
    });

    await page.goto(poll2.creatorPath);

    const packRegion2 = page.getByRole("region", { name: "Other options" });
    const ramenRow2 = packRegion2
      .getByRole("listitem")
      .filter({ hasText: /^Ramen/ });

    const ramenBar2Width = await getBarWidth(ramenRow2);
    expect(ramenBar2Width).toBeCloseTo(10, 1);
    await expect(ramenRow2.getByText("9%")).toBeVisible();
    await expect(ramenRow2.getByText("1 vote")).toBeVisible();

    const sushiVoterIndex = 5 + 3 + 2;
    await asVoter(poll1.id, getVoterToken(poll1, sushiVoterIndex));
    await page.goto(poll1.votePath);

    const voterPack = page.getByRole("region", { name: "Other options" });
    const voterRamenRow = voterPack
      .getByRole("listitem")
      .filter({ hasText: /^Ramen/ });
    const voterBurgersRow = voterPack
      .getByRole("listitem")
      .filter({ hasText: /^Burgers/ });
    const voterSushiRow = voterPack
      .getByRole("listitem")
      .filter({ hasText: /^Sushi/ });
    const voterPhoRow = voterPack
      .getByRole("listitem")
      .filter({ hasText: /^Pho/ });

    expect(
      await voterRamenRow
        .locator("[data-bar]")
        .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width)),
    ).toBeCloseTo(60, 1);
    expect(
      await voterBurgersRow
        .locator("[data-bar]")
        .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width)),
    ).toBeCloseTo(40, 1);
    expect(
      await voterSushiRow
        .locator("[data-bar]")
        .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width)),
    ).toBeCloseTo(20, 1);
    expect(
      await voterPhoRow
        .locator("[data-bar]")
        .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width)),
    ).toBeCloseTo(0, 1);
  });
});
