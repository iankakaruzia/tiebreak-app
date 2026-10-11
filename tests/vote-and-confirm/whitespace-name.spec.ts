// spec: specs/04-vote-and-confirm.md § 2.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Identity and ballot", () => {
  test("Whitespace-only name does not enable the cast button", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Fill name with '   ' (three spaces) and select Pepperoni.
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

    const nameField = page.getByRole("textbox", { name: "Your name" });
    const castButton = page.getByRole("button", { name: /cast my vote/i });

    await nameField.fill("   ");
    await page.getByRole("radio", { name: "Pepperoni" }).check();

    // expect: 'Cast my vote' stays disabled, text 'Cast my vote'
    await expect(castButton).toBeDisabled();
    await expect(castButton).toHaveText("Cast my vote");

    // 2. Change the name to '  Sam  '.
    await nameField.fill("  Sam  ");

    // expect: Button enables
    await expect(castButton).toBeEnabled();
  });
});
