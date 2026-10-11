// spec: specs/06-live-race.md § 4.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { getVoterToken } from "./helpers";

test.describe("Suggested options", () => {
  test("Pending and declined suggestions never appear in the race", async ({
    page,
    creator,
    seedPoll,
    asVoter,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      title: "Pizza night: what are we ordering?",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
          votes: 2,
        },
        {
          label: "Pineapple",
          suggestedBy: "Lena",
          suggestionStatus: "declined",
          votes: 1,
        },
      ],
    });

    await page.goto(poll.creatorPath);

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const packRegion = page.getByRole("region", { name: "Other options" });

    await expect(leaderCard.getByText("60%")).toBeVisible();
    await expect(leaderCard.getByText("3 of 5 votes")).toBeVisible();

    const packItems = packRegion.getByRole("listitem");
    await expect(packItems).toHaveCount(1);
    await expect(packItems.first().getByText("Pepperoni")).toBeVisible();

    await expect(leaderCard.getByText("Just order salads")).toHaveCount(0);
    await expect(leaderCard.getByText("Pineapple")).toHaveCount(0);
    await expect(packRegion.getByText("Just order salads")).toHaveCount(0);
    await expect(packRegion.getByText("Pineapple")).toHaveCount(0);

    await expect(
      page
        .getByRole("region", { name: "Suggestion from Sam" })
        .getByText("Just order salads"),
    ).toBeVisible();

    await expect(page.getByText("Pineapple")).toHaveCount(0);

    const tally = leaderCard.getByTestId("tally");
    const litTicks = tally.locator(".bg-butter");
    const unlitTicks = tally.locator(".bg-tangerine-deep");
    const totalTicks = (await litTicks.count()) + (await unlitTicks.count());
    expect(totalTicks).toBe(5);

    await asVoter(poll.id, getVoterToken(poll, 0));
    await page.goto(poll.votePath);

    await expect(page.getByText(/Live · 5 votes in/)).toBeVisible();
    await expect(page.getByText("Just order salads")).toHaveCount(0);
    await expect(page.getByText("Pineapple")).toHaveCount(0);
  });
});
