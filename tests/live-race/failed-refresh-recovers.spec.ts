// spec: specs/06-live-race.md § 8.6
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Live updates and announcements", () => {
  test("A failed refresh keeps the last numbers and recovers on the next", async ({
    page,
    browser,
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

    await page.clock.install();
    await page.goto(poll.creatorPath);

    await expect(
      page
        .getByRole("region", { name: "Leading option" })
        .getByText("3 of 6 votes"),
    ).toBeVisible();

    await page.route("**/api/trpc/polls.getCreatorPoll**", (route) =>
      route.fulfill({ status: 500, body: "Internal Server Error" }),
    );

    await page.clock.runFor(5000);
    await page.clock.runFor(5000);
    await page.clock.runFor(5000);

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    await expect(leaderCard.getByText("Detroit-style")).toBeVisible();
    await expect(leaderCard.getByText("50%")).toBeVisible();
    await expect(leaderCard.getByText("3 of 6 votes")).toBeVisible();
    await expect(
      page.getByText("6 votes in \u2014 still anyone\u2019s game"),
    ).toBeVisible();

    await expect(page.getByText(/this poll is missing/i)).toHaveCount(0);

    await page.unroute("**/api/trpc/polls.getCreatorPoll**");

    const voterContext = await browser.newContext();
    try {
      const voterPage = await voterContext.newPage();
      await voterPage.goto(poll.votePath);
      await voterPage.getByRole("textbox", { name: "Your name" }).fill("Zed");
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
        .getByRole("radio", { name: "Detroit-style" })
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

    await expect(leaderCard.getByText("4 of 7 votes")).toBeVisible();
    await expect(page.getByText("7 votes in")).toBeVisible();
  });
});
