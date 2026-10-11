// spec: specs/04-vote-and-confirm.md § 4.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Casting and receipt", () => {
  test("Double-clicking 'Yes, cast it' sends one vote", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll (6 votes). Fill the name, pick 'Pepperoni', open the dialog and double-click 'Yes, cast it'.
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

    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("radio", { name: "Pepperoni" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();

    // Double-click 'Yes, cast it'
    const yesCastIt = dialog.getByRole("button", { name: "Yes, cast it" });
    await yesCastIt.dblclick();

    // expect: The receipt 'Vote counted, <name>' appears and no 'Could not cast your vote' alert is shown
    await expect(page.getByText(/vote counted/i)).toBeVisible();
    await expect(page.getByText(/could not cast your vote/i)).toHaveCount(0);

    // expect: race shows '7 votes'
    await expect(page.getByText("7 votes").first()).toBeVisible();
  });
});
