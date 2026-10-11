// spec: specs/07-close-and-reveal.md § 11.6
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Reopen", () => {
  test("Reopen then end again reflects added votes", async ({
    page,
    browser,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });

    await page.goto(poll.creatorPath);
    await page.getByRole("button", { name: "Reopen voting" }).click();
    const dialog = page.getByRole("dialog", { name: "Reopen voting?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Reopen voting" }).click();
    await expect(page.getByText("Voting open")).toBeVisible();

    for (const voterName of ["Yan", "Zed"]) {
      const voterContext = await browser.newContext();
      try {
        const voterPage = await voterContext.newPage();
        await voterPage.goto(poll.votePath);

        await voterPage
          .getByRole("textbox", { name: "Your name" })
          .fill(voterName);
        await voterPage
          .getByRole("group", { name: "Pick one" })
          .getByRole("radio", { name: "Ramen" })
          .check();
        await voterPage.getByRole("button", { name: /cast my vote/i }).click();
        const confirmDialog = voterPage.getByRole("dialog", {
          name: /lock in your vote/i,
        });
        await expect(confirmDialog).toBeVisible();
        await confirmDialog
          .getByRole("button", { name: "Yes, cast it" })
          .click();
        await expect(
          voterPage.getByText(new RegExp(`vote counted, ${voterName}`, "i")),
        ).toBeVisible();
      } finally {
        await voterContext.close();
      }
    }

    await page.goto(poll.creatorPath);
    await expect(page.getByText(/5 votes in/)).toBeVisible();
    await page.getByRole("button", { name: "End voting" }).click();

    await expect(
      page.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();
    const winnerRegion = page.getByRole("region", { name: "Winning option" });
    await expect(
      winnerRegion.getByRole("heading", { name: "Ramen" }),
    ).toBeVisible();
    await expect(winnerRegion.getByText("3 votes · won by 1")).toBeVisible();
    await expect(winnerRegion.getByText("Kai")).toBeVisible();
    await expect(winnerRegion.getByText("Yan")).toBeVisible();
    await expect(winnerRegion.getByText("Zed")).toBeVisible();

    const fullResults = page.getByRole("region", { name: "Full results" });
    await expect(fullResults.getByText("Tacos")).toBeVisible();
    await expect(fullResults.getByText("2 votes")).toBeVisible();
    await expect(fullResults.getByText("Priya")).toBeVisible();
    await expect(fullResults.getByText("Ada")).toBeVisible();

    await expect(
      page.getByText(/5 votes in\. Closed .+ by Casey Tester\./),
    ).toBeVisible();
  });
});
