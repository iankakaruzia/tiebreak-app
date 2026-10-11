// spec: specs/06-live-race.md § 3.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Ties and zero states", () => {
  test("Two options tied for the lead are both shown and described in words", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 2 },
        { label: "Ramen", votes: 2 },
        { label: "Burgers", votes: 1 },
      ],
    });

    await page.goto(poll.creatorPath);

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const packRegion = page.getByRole("region", { name: "Other options" });

    await expect(leaderCard.getByText("Tied for the lead")).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Tacos" }),
    ).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Ramen" }),
    ).toBeVisible();

    await expect(leaderCard.getByText("40%", { exact: true })).toBeVisible();
    await expect(
      leaderCard.getByText("Tied at 2 votes each · 40% each of 5 votes"),
    ).toBeVisible();

    await expect(
      page.getByText("5 votes in \u2014 it\u2019s a dead heat"),
    ).toBeVisible();

    const tally = leaderCard.getByTestId("tally");
    await expect(tally.locator(".bg-butter")).toHaveCount(4);
    await expect(tally.locator(".bg-tangerine-deep")).toHaveCount(1);

    const packItems = packRegion.getByRole("listitem");
    await expect(packItems).toHaveCount(1);
    const burgersRow = packItems.first();
    await expect(burgersRow.getByText("Burgers")).toBeVisible();
    await expect(burgersRow.getByText("20%")).toBeVisible();
    await expect(burgersRow.getByText("1 vote")).toBeVisible();
    await expect(burgersRow.getByText(/Tied with/i)).toHaveCount(0);

    await expect(leaderCard.getByText("In the lead")).toHaveCount(0);
  });
});
