// spec: specs/04-vote-and-confirm.md § 3.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Confirm dialog", () => {
  test("Escape closes the dialog without casting and restores focus", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Fill name, select option, open dialog, press Escape.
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

    let castVoteRequestMade = false;
    await page.route("**/api/trpc/polls.castVote**", async (route) => {
      castVoteRequestMade = true;
      await route.continue();
    });

    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("radio", { name: "Pepperoni" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");

    // expect: Dialog closes; no castVote request is made
    await expect(dialog).toHaveCount(0);
    expect(castVoteRequestMade).toBe(false);

    // expect: Focus returns to the cast button ('Cast my vote for Pepperoni')
    const castButton = page.getByRole("button", {
      name: "Cast my vote for Pepperoni",
    });
    await expect(castButton).toBeFocused();

    // expect: Name text and the selected option are unchanged
    await expect(page.getByRole("textbox", { name: "Your name" })).toHaveValue(
      "Sam",
    );
    await expect(page.getByRole("radio", { name: "Pepperoni" })).toBeChecked();

    // expect: Page is still the ballot
    await expect(page.getByRole("group", { name: "Pick one" })).toBeVisible();
  });
});
