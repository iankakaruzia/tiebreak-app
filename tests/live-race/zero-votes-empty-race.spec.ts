// spec: specs/06-live-race.md § 3.5
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Ties and zero states", () => {
  test("Zero votes shows an honest empty race", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 0 },
        { label: "Ramen", votes: 0 },
        { label: "Burgers", votes: 0 },
      ],
    });

    await page.goto(poll.creatorPath);

    const leaderCard = page.getByRole("region", { name: "Leading option" });

    await expect(leaderCard.getByText("No votes yet")).toBeVisible();
    await expect(leaderCard.getByText("Nobody has voted yet")).toBeVisible();
    await expect(
      leaderCard.getByText("Share the link to get the race going."),
    ).toBeVisible();

    await expect(
      page.getByText("No votes yet", { exact: true }).last(),
    ).toBeVisible();

    await expect(page.getByText("Nobody has voted yet.")).toBeVisible();

    await expect(leaderCard.getByTestId("tally")).toHaveCount(0);

    await expect(leaderCard.getByText("In the lead")).toHaveCount(0);
    await expect(leaderCard.getByText("Tied for the lead")).toHaveCount(0);
    await expect(leaderCard.getByText(/ahead by/)).toHaveCount(0);

    const leaderText = await leaderCard.innerText();
    expect(leaderText).not.toMatch(/\d+%/);

    const packRegion = page.getByRole("region", { name: "Other options" });
    const packCount = await packRegion.count();
    if (packCount > 0) {
      const packItems = packRegion.getByRole("listitem");
      const count = await packItems.count();
      for (let i = 0; i < count; i++) {
        const row = packItems.nth(i);
        await expect(row.getByText("0%")).toBeVisible();
        await expect(row.getByText("0 votes")).toBeVisible();
        await expect(row.getByText(/Tied with/i)).toHaveCount(0);
      }
    }
  });
});
