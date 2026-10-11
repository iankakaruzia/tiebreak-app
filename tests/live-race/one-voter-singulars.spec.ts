// spec: specs/06-live-race.md § 1.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Leader and tally", () => {
  test("A single voter reads in correct singulars", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 1 },
        { label: "Ramen", votes: 0 },
        { label: "Burgers", votes: 0 },
      ],
    });

    await page.goto(poll.creatorPath);

    const leaderCard = page.getByRole("region", { name: "Leading option" });

    await expect(leaderCard.getByText("In the lead")).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Tacos" }),
    ).toBeVisible();
    await expect(leaderCard.getByText("100%")).toBeVisible();
    await expect(
      leaderCard.getByText("1 of 1 vote · ahead by 1"),
    ).toBeVisible();

    await expect(
      page.getByText("1 vote in \u2014 still anyone\u2019s game"),
    ).toBeVisible();

    const tally = leaderCard.getByTestId("tally");
    await expect(tally.locator(".bg-butter")).toHaveCount(1);
    await expect(tally.locator(".bg-tangerine-deep")).toHaveCount(0);

    await expect(
      page.getByText(/1 of your crew voted · last one/),
    ).toBeVisible();

    const packRegion = page.getByRole("region", { name: "Other options" });
    const ramenRow = packRegion
      .getByRole("listitem")
      .filter({ hasText: "Ramen" });
    const burgersRow = packRegion
      .getByRole("listitem")
      .filter({ hasText: "Burgers" });

    await expect(ramenRow.getByText("0%")).toBeVisible();
    await expect(ramenRow.getByText("0 votes")).toBeVisible();
    await expect(burgersRow.getByText("0%")).toBeVisible();
    await expect(burgersRow.getByText("0 votes")).toBeVisible();
  });
});
