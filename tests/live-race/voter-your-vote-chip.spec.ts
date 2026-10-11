// spec: specs/06-live-race.md § 7.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { getVoterToken } from "./helpers";

test.describe("Voter view", () => {
  test("'Your vote' chip marks the backed option whether it leads or trails", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.goto(poll.votePath);

    await page.evaluate(([key, val]) => localStorage.setItem(key, val), [
      `tiebreak:voter:${poll.id}`,
      getVoterToken(poll, 0),
    ] as const);
    await page.reload();

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const packRegion = page.getByRole("region", { name: "Other options" });

    await expect(page.getByText("You backed Detroit-style")).toBeVisible();
    await expect(page.getByText(/votes are final/i)).toBeVisible();

    await expect(leaderCard.getByText("Your vote")).toHaveCount(1);
    await expect(packRegion.getByText("Your vote")).toHaveCount(0);

    await page.evaluate(([key, val]) => localStorage.setItem(key, val), [
      `tiebreak:voter:${poll.id}`,
      getVoterToken(poll, 5),
    ] as const);
    await page.reload();

    const leaderCard2 = page.getByRole("region", { name: "Leading option" });
    const packRegion2 = page.getByRole("region", { name: "Other options" });

    await expect(page.getByText("You backed Margherita")).toBeVisible();

    const margheritaRow = packRegion2
      .getByRole("listitem")
      .filter({ hasText: "Margherita" });
    await expect(margheritaRow.getByText("Your vote")).toHaveCount(1);
    await expect(leaderCard2.getByText("Your vote")).toHaveCount(0);
  });
});
