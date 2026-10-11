// spec: specs/06-live-race.md § 2.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { getVoterToken } from "./helpers";

test.describe("Pack", () => {
  test("Trailing options are listed by votes descending with percent and count text", async ({
    page,
    creator,
    seedPoll,
    asVoter,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Sushi", votes: 1 },
        { label: "Burgers", votes: 2 },
        { label: "Ramen", votes: 3 },
        { label: "Tacos", votes: 5 },
      ],
    });

    await page.goto(poll.creatorPath);

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const packRegion = page.getByRole("region", { name: "Other options" });

    await expect(
      leaderCard.getByRole("heading", { name: "Tacos" }),
    ).toBeVisible();
    await expect(leaderCard.getByText("45%")).toBeVisible();
    await expect(
      leaderCard.getByText("5 of 11 votes · ahead by 2"),
    ).toBeVisible();

    const packItems = packRegion.getByRole("listitem");
    await expect(packItems).toHaveCount(3);

    const ramenRow = packItems.nth(0);
    await expect(ramenRow.getByText("Ramen")).toBeVisible();
    await expect(ramenRow.getByText("27%")).toBeVisible();
    await expect(ramenRow.getByText("3 votes")).toBeVisible();

    const burgersRow = packItems.nth(1);
    await expect(burgersRow.getByText("Burgers")).toBeVisible();
    await expect(burgersRow.getByText("18%")).toBeVisible();
    await expect(burgersRow.getByText("2 votes")).toBeVisible();

    const sushiRow = packItems.nth(2);
    await expect(sushiRow.getByText("Sushi")).toBeVisible();
    await expect(sushiRow.getByText("9%")).toBeVisible();

    await expect(sushiRow.getByText("1 vote")).toBeVisible();

    await asVoter(poll.id, getVoterToken(poll, 0));
    await page.goto(poll.votePath);

    const voterPack = page.getByRole("region", { name: "Other options" });
    const voterItems = voterPack.getByRole("listitem");

    await expect(voterItems.nth(0).getByText("Ramen")).toBeVisible();
    await expect(voterItems.nth(0).getByText("27%")).toBeVisible();
    await expect(voterItems.nth(0).getByText("3 votes")).toBeVisible();

    await expect(voterItems.nth(1).getByText("Burgers")).toBeVisible();
    await expect(voterItems.nth(1).getByText("18%")).toBeVisible();
    await expect(voterItems.nth(1).getByText("2 votes")).toBeVisible();

    await expect(voterItems.nth(2).getByText("Sushi")).toBeVisible();
    await expect(voterItems.nth(2).getByText("9%")).toBeVisible();
    await expect(voterItems.nth(2).getByText("1 vote")).toBeVisible();
  });
});
