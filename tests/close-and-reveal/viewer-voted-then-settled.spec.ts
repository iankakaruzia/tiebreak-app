// spec: specs/07-close-and-reveal.md § 9.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Viewer context", () => {
  test("Voter who votes before the poll is ended sees 'You' after settle", async ({
    page,
    browser,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
        "Burgers",
      ],
    });

    const voterContext = await browser.newContext();
    try {
      const voterPage = await voterContext.newPage();
      await voterPage.goto(poll.votePath);

      await voterPage.getByRole("textbox", { name: "Your name" }).fill("Zed");
      await voterPage
        .getByRole("group", { name: "Pick one" })
        .getByRole("radio", { name: "Burgers" })
        .check();
      await voterPage.getByRole("button", { name: /cast my vote/i }).click();

      const confirmDialog = voterPage.getByRole("dialog", {
        name: /lock in your vote/i,
      });
      await expect(confirmDialog).toBeVisible();
      await confirmDialog.getByRole("button", { name: "Yes, cast it" }).click();

      await expect(voterPage.getByText(/vote counted, Zed/i)).toBeVisible();
      const beforeText = await voterPage.locator("body").innerText();
      expect(beforeText).not.toContain("Priya");

      await page.goto(poll.creatorPath);
      await page.getByRole("button", { name: "End voting" }).click();
      await expect(
        page.getByRole("heading", { name: "It’s settled.", level: 1 }),
      ).toBeVisible();

      await voterPage.reload();

      await expect(
        voterPage.getByRole("heading", { name: "It’s settled.", level: 1 }),
      ).toBeVisible();
      const winnerRegion = voterPage.getByRole("region", {
        name: "Winning option",
      });
      await expect(
        winnerRegion.getByRole("heading", { name: "Tacos" }),
      ).toBeVisible();
      await expect(winnerRegion.getByText("2 votes")).toBeVisible();

      const burgersRow = voterPage
        .getByRole("region", { name: "Full results" })
        .getByRole("listitem")
        .filter({ hasText: "Burgers" });
      await expect(burgersRow.getByText("1 vote")).toBeVisible();
      await expect(burgersRow.getByText("You", { exact: true })).toBeVisible();

      await expect(
        voterPage.getByText("You didn\u2019t vote this time."),
      ).toHaveCount(0);
    } finally {
      await voterContext.close();
    }
  });
});
