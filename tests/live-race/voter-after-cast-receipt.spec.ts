// spec: specs/06-live-race.md § 7.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Voter view", () => {
  test("After casting, the voter sees the receipt and live header", async ({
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

    await page.getByRole("textbox", { name: "Your name" }).fill("Zed");
    await page
      .getByRole("radiogroup", { name: "Pick a face" })
      .getByRole("radio", { name: "Face 1" })
      .check();
    await page
      .getByRole("radiogroup", { name: "Pick a colour" })
      .getByRole("radio", { name: "Peach" })
      .check();
    await page
      .getByRole("group", { name: "Pick one" })
      .getByRole("radio", { name: "Margherita" })
      .check();

    await page.getByRole("button", { name: /cast my vote/i }).click();
    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();

    await expect(page).toHaveTitle(
      "You voted · Pizza night: what are we ordering? · Tiebreak",
    );

    const receiptRegion = page.getByRole("region", { name: "Your vote" });
    await expect(receiptRegion).toBeVisible();
    await expect(receiptRegion).toBeFocused();
    await expect(receiptRegion.getByText("Vote counted, Zed")).toBeVisible();
    await expect(
      receiptRegion.getByText("You picked Margherita"),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Pizza night: what are we ordering?",
      }),
    ).toBeVisible();

    await expect(page.getByText("Live · 7 votes in")).toBeVisible();
    await expect(page.getByText(/Closes .+ at .+/)).toBeVisible();

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const packRegion = page.getByRole("region", { name: "Other options" });

    await expect(leaderCard.getByText("In the lead")).toBeVisible();
    await expect(
      leaderCard.getByRole("heading", { name: "Detroit-style" }),
    ).toBeVisible();
    await expect(leaderCard.getByText("43%")).toBeVisible();
    await expect(
      leaderCard.getByText("3 of 7 votes · ahead by 1"),
    ).toBeVisible();
    await expect(leaderCard.getByText("Suggested by Priya")).toBeVisible();

    const pepperoniRow = packRegion
      .getByRole("listitem")
      .filter({ hasText: "Pepperoni" });
    await expect(
      pepperoniRow.getByText("29%", { exact: true }).first(),
    ).toBeVisible();
    await expect(
      pepperoniRow.getByText("2 votes", { exact: true }).first(),
    ).toBeVisible();
    await expect(pepperoniRow.getByText("Tied with Margherita")).toBeVisible();

    const margheritaRow = packRegion
      .getByRole("listitem")
      .filter({ hasText: "Margherita" });
    await expect(
      margheritaRow.getByText("29%", { exact: true }).first(),
    ).toBeVisible();
    await expect(
      margheritaRow.getByText("2 votes", { exact: true }).first(),
    ).toBeVisible();
    await expect(margheritaRow.getByText("Tied with Pepperoni")).toBeVisible();
    await expect(margheritaRow.getByText("Your vote")).toBeVisible();

    const tally = leaderCard.getByTestId("tally");
    await expect(tally.locator(".bg-butter")).toHaveCount(3);
    await expect(tally.locator(".bg-tangerine-deep")).toHaveCount(4);
  });
});
