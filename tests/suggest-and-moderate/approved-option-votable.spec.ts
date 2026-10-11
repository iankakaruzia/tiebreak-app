// spec: specs/05-suggest-and-moderate.md § 6.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Approve", () => {
  test("Approved option is on the public ballot and can be voted for", async ({
    page,
    creator,
    seedPoll,
    browser,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      options: [
        "Tacos",
        "Ramen",
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.goto(poll.creatorPath);
    const samCard = page.getByRole("region", { name: "Suggestion from Sam" });
    await expect(samCard).toBeVisible();
    await samCard.getByRole("button", { name: "Add it" }).click();
    await expect(samCard).toHaveCount(0);

    const voterContext = await browser.newContext();
    const voterPage = await voterContext.newPage();
    await voterPage.goto(poll.votePath);

    await expect(
      voterPage.getByRole("radio", { name: "Just order salads" }),
    ).toBeVisible();

    await voterPage.getByRole("radio", { name: "Just order salads" }).check();
    await voterPage
      .getByRole("textbox", { name: "Your name" })
      .fill("Voter One");
    await voterPage.getByRole("button", { name: /cast my vote/i }).click();

    const confirmDialog = voterPage.getByRole("dialog", {
      name: /lock in your vote/i,
    });
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "Yes, cast it" }).click();

    await expect(voterPage.getByText(/vote counted, Voter One/i)).toBeVisible();
    await expect(voterPage.getByText("1 vote", { exact: true })).toBeVisible();

    await voterContext.close();

    await expect(page.getByText("1 of 1 vote", { exact: true })).toBeVisible({
      timeout: 12000,
    });
  });
});
