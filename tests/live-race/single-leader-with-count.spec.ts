// spec: specs/06-live-race.md § 1.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Leader and tally", () => {
  test("Single leader shows label, name and percentage with its count", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      title: "Pizza night: what are we ordering?",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.goto(poll.creatorPath);

    const leaderCard = page.getByRole("region", { name: "Leading option" });

    await expect(leaderCard.getByText("In the lead")).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Detroit-style" }),
    ).toBeVisible();
    await expect(leaderCard.getByText("Suggested by Priya")).toBeVisible();

    await expect(leaderCard.getByText("50%")).toBeVisible();
    await expect(
      leaderCard.getByText("3 of 6 votes · ahead by 1"),
    ).toBeVisible();

    await expect(
      page.getByText("6 votes in — still anyone\u2019s game"),
    ).toBeVisible();

    await expect(leaderCard.getByText("50%")).toBeVisible();
    await expect(leaderCard.getByText("3 of 6 votes")).toBeVisible();

    const packRegion = page.getByRole("region", { name: "Other options" });
    const packItems = packRegion.getByRole("listitem");

    const pepperoniRow = packItems.filter({ hasText: "Pepperoni" });
    await expect(pepperoniRow.getByText("33%")).toBeVisible();
    await expect(pepperoniRow.getByText("2 votes")).toBeVisible();

    const margheritaRow = packItems.filter({ hasText: "Margherita" });
    await expect(margheritaRow.getByText("17%")).toBeVisible();
    await expect(margheritaRow.getByText("1 vote")).toBeVisible();

    const allPercentages = page.locator("text=/\\d+%/");
    const percentCount = await allPercentages.count();
    expect(percentCount).toBeGreaterThan(0);

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toMatch(/\bwins\b/i);
    expect(bodyText).not.toMatch(/\bwinner\b/i);
    await expect(leaderCard.getByText("In the lead")).toBeVisible();
  });
});
