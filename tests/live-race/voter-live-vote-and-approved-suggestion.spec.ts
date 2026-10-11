// spec: specs/06-live-race.md § 8.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { getVoterToken } from "./helpers";

test.describe("Live updates and announcements", () => {
  test("An open voter view updates with votes and a newly approved suggestion", async ({
    page,
    context,
    browser,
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
        { label: "Margherita", votes: 1 },
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    await asVoter(poll.id, getVoterToken(poll, 0));
    await page.clock.install();

    await page.goto(poll.votePath);

    await expect(page.getByText("Just order salads")).toHaveCount(0);
    await expect(page.getByText("Live · 6 votes in")).toBeVisible();

    const tab2 = await context.newPage();
    await tab2.goto(poll.creatorPath);

    const samCard = tab2.getByRole("region", { name: "Suggestion from Sam" });
    await expect(samCard).toBeVisible();
    await samCard.getByRole("button", { name: "Add it" }).click();

    await expect(
      tab2.getByText(/Just order salads added to the ballot with 0 votes/i),
    ).toBeVisible();

    await page.clock.runFor(5000);

    const packRegion = page.getByRole("region", { name: "Other options" });
    const saladRow = packRegion
      .getByRole("listitem")
      .filter({ hasText: "Just order salads" });
    await expect(saladRow).toBeVisible();
    await expect(saladRow.getByText("Suggested by Sam")).toBeVisible();
    await expect(saladRow.getByText("0%")).toBeVisible();
    await expect(saladRow.getByText("0 votes")).toBeVisible();

    await expect(page.getByText("Live · 6 votes in")).toBeVisible();

    const voterContext = await browser.newContext();
    try {
      const voterPage = await voterContext.newPage();
      await voterPage.goto(poll.votePath);
      await voterPage.getByRole("textbox", { name: "Your name" }).fill("Remy");
      await voterPage
        .getByRole("radiogroup", { name: "Pick a face" })
        .getByRole("radio", { name: "Face 1" })
        .check();
      await voterPage
        .getByRole("radiogroup", { name: "Pick a colour" })
        .getByRole("radio", { name: "Peach" })
        .check();
      await voterPage
        .getByRole("group", { name: "Pick one" })
        .getByRole("radio", { name: "Margherita" })
        .check();
      await voterPage.getByRole("button", { name: /cast my vote/i }).click();
      const dialog = voterPage.getByRole("dialog", {
        name: /lock in your vote/i,
      });
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Yes, cast it" }).click();
      await expect(voterPage.getByText(/vote counted/i)).toBeVisible();
    } finally {
      await voterContext.close();
    }

    await page.clock.runFor(5000);

    await expect(page.getByText("Live · 7 votes in")).toBeVisible();

    const pepperoniRow = packRegion
      .getByRole("listitem")
      .filter({ hasText: "Pepperoni" });
    await expect(
      pepperoniRow.getByText("2 votes", { exact: true }).first(),
    ).toBeVisible();
    await expect(pepperoniRow.getByText("Tied with Margherita")).toBeVisible();

    const margheritaRow = packRegion
      .getByRole("listitem")
      .filter({ hasText: "Margherita" });
    await expect(
      margheritaRow.getByText("2 votes", { exact: true }).first(),
    ).toBeVisible();
    await expect(margheritaRow.getByText("Tied with Pepperoni")).toBeVisible();

    await tab2.close();
  });
});
