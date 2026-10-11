// spec: specs/06-live-race.md § 1.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { getVoterToken } from "./helpers";

test.describe("Leader and tally", () => {
  test("Tally switches from ticks to a meter past 20 voters", async ({
    page,
    creator,
    seedPoll,
    asVoter,
  }) => {
    const poll20 = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 11 },
        { label: "Ramen", votes: 9 },
      ],
    });

    await page.goto(poll20.creatorPath);

    const leaderCard20 = page.getByRole("region", { name: "Leading option" });
    const tally20 = leaderCard20.getByTestId("tally");

    await expect(tally20.locator(".bg-butter")).toHaveCount(11);
    await expect(tally20.locator(".bg-tangerine-deep")).toHaveCount(9);

    await expect(leaderCard20.getByText("55%")).toBeVisible();
    await expect(
      leaderCard20.getByText("11 of 20 votes · ahead by 2"),
    ).toBeVisible();

    const poll21 = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 11 },
        { label: "Ramen", votes: 10 },
      ],
    });

    await page.goto(poll21.creatorPath);

    const leaderCard21 = page.getByRole("region", { name: "Leading option" });
    const tally21 = leaderCard21.getByTestId("tally");

    await expect(tally21.locator(".bg-butter")).toHaveCount(0);
    await expect(tally21.locator(".bg-tangerine-deep")).toHaveCount(0);

    const fillWidth = await tally21
      .locator("[style*='width']")
      .first()
      .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width));
    expect(fillWidth).toBeCloseTo(52.38, 0);

    await expect(leaderCard21.getByText("52%")).toBeVisible();
    await expect(
      leaderCard21.getByText("11 of 21 votes · ahead by 1"),
    ).toBeVisible();
    await expect(
      page.getByText("21 votes in \u2014 still anyone\u2019s game"),
    ).toBeVisible();

    await expect(tally21).toHaveAttribute("aria-hidden", "true");

    await asVoter(poll21.id, getVoterToken(poll21, 0));
    await page.goto(poll21.votePath);

    const voterLeaderCard = page.getByRole("region", {
      name: "Leading option",
    });
    const voterTally = voterLeaderCard.getByTestId("tally");

    await expect(voterTally.locator(".bg-butter")).toHaveCount(0);
    await expect(voterTally.locator(".bg-tangerine-deep")).toHaveCount(0);
    await expect(voterLeaderCard.getByText("52%")).toBeVisible();
    await expect(
      voterLeaderCard.getByText("11 of 21 votes · ahead by 1"),
    ).toBeVisible();
  });
});
