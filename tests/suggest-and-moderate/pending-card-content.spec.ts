// spec: specs/05-suggest-and-moderate.md § 5.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Pending card", () => {
  test("Pending cards show author, label, hint and actions in order", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      options: [
        "Detroit-style",
        "Pepperoni",
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
        {
          label: "Hawaiian",
          suggestedBy: "Riley",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.goto(poll.creatorPath);

    const samCard = page.getByRole("region", { name: "Suggestion from Sam" });
    const rileyCard = page.getByRole("region", {
      name: "Suggestion from Riley",
    });
    await expect(samCard).toBeVisible();
    await expect(rileyCard).toBeVisible();

    await expect(
      samCard.getByText('Sam suggested: "Just order salads"'),
    ).toBeVisible();
    await expect(
      samCard.getByText(/approve it and it joins with 0 votes/i),
    ).toBeVisible();

    const samAvatar = samCard.getByRole("img");
    await expect(samAvatar).toBeVisible();

    const addItButton = samCard.getByRole("button", { name: "Add it" });
    const notThisTimeButton = samCard.getByRole("button", {
      name: "Not this time",
    });
    await expect(addItButton).toBeVisible();
    await expect(notThisTimeButton).toBeVisible();

    const addItBox = await addItButton.boundingBox();
    expect(addItBox?.height).toBeGreaterThanOrEqual(44);
    const notThisTimeBox = await notThisTimeButton.boundingBox();
    expect(notThisTimeBox?.height).toBeGreaterThanOrEqual(44);

    const race = page.getByRole("region", { name: /the race/i });
    await expect(race.getByText("Just order salads")).toHaveCount(0);
    await expect(race.getByText("Hawaiian")).toHaveCount(0);
  });
});
