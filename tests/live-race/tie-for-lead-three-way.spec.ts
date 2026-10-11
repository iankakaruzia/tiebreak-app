// spec: specs/06-live-race.md § 3.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Ties and zero states", () => {
  test("Three options tied for the lead", async ({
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
        { label: "Burgers", votes: 2 },
      ],
    });

    await page.goto(poll.creatorPath);

    const leaderCard = page.getByRole("region", { name: "Leading option" });

    await expect(leaderCard.getByText("Tied for the lead")).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Tacos" }),
    ).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Ramen" }),
    ).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Burgers" }),
    ).toBeVisible();

    await expect(leaderCard.getByText("33%", { exact: true })).toBeVisible();
    await expect(
      leaderCard.getByText("Tied at 2 votes each · 33% each of 6 votes"),
    ).toBeVisible();

    await expect(
      page.getByRole("region", { name: "Other options" }),
    ).toHaveCount(0);

    await expect(
      page.getByText("6 votes in \u2014 it\u2019s a dead heat"),
    ).toBeVisible();

    const tally = leaderCard.getByTestId("tally");
    await expect(tally.locator(".bg-butter")).toHaveCount(6);
    await expect(tally.locator(".bg-tangerine-deep")).toHaveCount(0);
  });
});
