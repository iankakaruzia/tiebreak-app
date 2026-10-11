// spec: specs/06-live-race.md § 4.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { getVoterToken } from "./helpers";

test.describe("Suggested options", () => {
  test("Suggested options carry their suggester in the lead and in the pack", async ({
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
        { label: "Margherita", votes: 1, suggestedBy: "Noor" },
      ],
    });

    await page.goto(poll.creatorPath);

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const packRegion = page.getByRole("region", { name: "Other options" });

    await expect(leaderCard.getByText("Suggested by Priya")).toBeVisible();

    const margheritaRow = packRegion
      .getByRole("listitem")
      .filter({ hasText: "Margherita" });
    await expect(margheritaRow.getByText("Suggested by Noor")).toBeVisible();

    const pepperoniRow = packRegion
      .getByRole("listitem")
      .filter({ hasText: "Pepperoni" });
    await expect(pepperoniRow.getByText(/Suggested by/)).toHaveCount(0);

    await asVoter(poll.id, getVoterToken(poll, 0));
    await page.goto(poll.votePath);

    const voterLeader = page.getByRole("region", { name: "Leading option" });
    const voterPack = page.getByRole("region", { name: "Other options" });

    await expect(voterLeader.getByText("Suggested by Priya")).toBeVisible();

    const voterMargherita = voterPack
      .getByRole("listitem")
      .filter({ hasText: "Margherita" });
    await expect(voterMargherita.getByText("Suggested by Noor")).toBeVisible();

    const voterPepperoni = voterPack
      .getByRole("listitem")
      .filter({ hasText: "Pepperoni" });
    await expect(voterPepperoni.getByText(/Suggested by/)).toHaveCount(0);
  });
});
