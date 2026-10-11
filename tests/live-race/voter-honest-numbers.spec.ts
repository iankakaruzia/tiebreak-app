// spec: specs/06-live-race.md § 7.5
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { getVoterToken } from "./helpers";

test.describe("Voter view", () => {
  test("Voter numbers, ticks and tie wording match the creator's", async ({
    page,
    seedPoll,
    asVoter,
  }) => {
    const poll1 = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await asVoter(poll1.id, getVoterToken(poll1, 0));
    await page.goto(poll1.votePath);

    const leaderCard1 = page.getByRole("region", { name: "Leading option" });
    const packRegion1 = page.getByRole("region", { name: "Other options" });

    await expect(page.getByText("Live · 6 votes in")).toBeVisible();

    await expect(leaderCard1.getByText("In the lead")).toBeVisible();
    await expect(
      leaderCard1.getByRole("heading", { name: "Detroit-style" }),
    ).toBeVisible();
    await expect(leaderCard1.getByText("50%")).toBeVisible();
    await expect(leaderCard1.getByText("3 of 6 votes")).toBeVisible();
    await expect(leaderCard1.getByText(/ahead by 1/)).toBeVisible();

    const tally1 = leaderCard1.getByTestId("tally");
    await expect(tally1.locator(".bg-butter")).toHaveCount(3);
    await expect(tally1.locator(".bg-tangerine-deep")).toHaveCount(3);

    const pepperoniRow = packRegion1
      .getByRole("listitem")
      .filter({ hasText: "Pepperoni" });
    await expect(pepperoniRow.getByText("33%")).toBeVisible();
    await expect(pepperoniRow.getByText("2 votes")).toBeVisible();
    const pepperoniBarWidth = await pepperoniRow
      .locator("[data-bar]")
      .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width));
    expect(pepperoniBarWidth).toBeCloseTo(66.67, 0);

    const margheritaRow = packRegion1
      .getByRole("listitem")
      .filter({ hasText: "Margherita" });
    await expect(margheritaRow.getByText("17%")).toBeVisible();
    await expect(margheritaRow.getByText("1 vote")).toBeVisible();
    const margheritaBarWidth = await margheritaRow
      .locator("[data-bar]")
      .evaluate((el) => Number.parseFloat((el as HTMLElement).style.width));
    expect(margheritaBarWidth).toBeCloseTo(33.33, 0);

    const leaderText = await leaderCard1.innerText();
    const packText = (await packRegion1.innerText()) ?? "";
    const allText = leaderText + packText;
    const percentMatches = allText.match(/\d+%/g) ?? [];
    expect(percentMatches.length).toBeGreaterThan(0);

    const poll2 = await seedPoll({
      title: "Dinner choice",
      creatorName: "Morgan",
      options: [
        { label: "Tacos", votes: 2 },
        { label: "Ramen", votes: 2 },
        { label: "Burgers", votes: 1 },
      ],
    });

    await asVoter(poll2.id, getVoterToken(poll2, 0));
    await page.goto(poll2.votePath);

    const leaderCard2 = page.getByRole("region", { name: "Leading option" });
    const packRegion2 = page.getByRole("region", { name: "Other options" });

    await expect(leaderCard2.getByText("Tied for the lead")).toBeVisible();
    await expect(
      leaderCard2.getByRole("heading", { name: "Tacos" }),
    ).toBeVisible();
    await expect(
      leaderCard2.getByRole("heading", { name: "Ramen" }),
    ).toBeVisible();

    await expect(
      leaderCard2.getByText("Tied at 2 votes each · 40% each of 5 votes"),
    ).toBeVisible();

    const burgersRow2 = packRegion2
      .getByRole("listitem")
      .filter({ hasText: "Burgers" });
    await expect(burgersRow2.getByText(/Tied with/i)).toHaveCount(0);
  });
});
