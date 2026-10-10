// spec: specs/04-vote-and-confirm.md § 3.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Confirm dialog", () => {
  test("Confirm dialog contents and initial focus", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Fill '  Sam  ', select Pepperoni, click 'Cast my vote for Pepperoni'.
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

    await page.getByRole("textbox", { name: "Your name" }).fill("  Sam  ");
    await page.getByRole("radio", { name: "Pepperoni" }).check();
    await page
      .getByRole("button", { name: "Cast my vote for Pepperoni" })
      .click();

    // expect: A dialog titled 'Lock in your vote?' opens (role dialog, aria-modal)
    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");

    // expect: Description: 'One vote each, and it's final — you can't change it once it lands.'
    await expect(dialog.getByText(/one vote each.*final/i)).toBeVisible();

    // expect: Card shows 'YOUR PICK' / 'Pepperoni' and 'Voting as Sam' (trimmed)
    await expect(dialog.getByText(/your pick/i)).toBeVisible();
    await expect(dialog.getByText("Pepperoni")).toBeVisible();
    await expect(dialog.getByText(/voting as Sam/i)).toBeVisible();

    // expect: Buttons 'Yes, cast it' and 'Go back' are present
    await expect(
      dialog.getByRole("button", { name: "Yes, cast it" }),
    ).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Go back" })).toBeVisible();

    // expect: Initial focus is on 'Yes, cast it'
    const yesCastIt = dialog.getByRole("button", { name: "Yes, cast it" });
    await expect(yesCastIt).toBeFocused();

    // expect: No castVote request has been sent yet
    expect(castVoteRequestMade).toBe(false);
  });
});
