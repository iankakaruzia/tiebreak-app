// spec: specs/06-live-race.md § 3.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Ties and zero states", () => {
  test("Ties inside the pack name the other tied options", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 6 },
        { label: "Ramen", votes: 2 },
        { label: "Burgers", votes: 2 },
        { label: "Sushi", votes: 1 },
        { label: "Pho", votes: 1 },
        { label: "Dumplings", votes: 1 },
      ],
    });

    await page.goto(poll.creatorPath);

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const packRegion = page.getByRole("region", { name: "Other options" });
    const packItems = packRegion.getByRole("listitem");

    await expect(leaderCard.getByText("In the lead")).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Tacos" }),
    ).toBeVisible();
    await expect(leaderCard.getByText("46%")).toBeVisible();
    await expect(
      leaderCard.getByText("6 of 13 votes · ahead by 4"),
    ).toBeVisible();

    const ramenRow = packItems.filter({ hasText: /^Ramen/ });
    await expect(ramenRow.getByText("Tied with Burgers")).toBeVisible();
    await expect(ramenRow.getByText("15%")).toBeVisible();
    await expect(ramenRow.getByText("2 votes")).toBeVisible();

    const burgersRow = packItems.filter({ hasText: /^Burgers/ });
    await expect(burgersRow.getByText("Tied with Ramen")).toBeVisible();
    await expect(burgersRow.getByText("15%")).toBeVisible();
    await expect(burgersRow.getByText("2 votes")).toBeVisible();

    const sushiRow = packItems.filter({ hasText: /^Sushi/ });
    await expect(
      sushiRow.getByText("Tied with Pho and Dumplings"),
    ).toBeVisible();
    await expect(sushiRow.getByText("8%")).toBeVisible();
    await expect(sushiRow.getByText("1 vote")).toBeVisible();

    const phoRow = packItems.filter({ hasText: /^Pho/ });
    await expect(
      phoRow.getByText("Tied with Sushi and Dumplings"),
    ).toBeVisible();
    await expect(phoRow.getByText("8%")).toBeVisible();
    await expect(phoRow.getByText("1 vote")).toBeVisible();

    const dumplingsRow = packItems.filter({ hasText: /^Dumplings/ });
    await expect(
      dumplingsRow.getByText("Tied with Sushi and Pho"),
    ).toBeVisible();
    await expect(dumplingsRow.getByText("8%")).toBeVisible();
    await expect(dumplingsRow.getByText("1 vote")).toBeVisible();
  });
});
