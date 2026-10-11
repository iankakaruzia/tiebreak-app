// spec: specs/04-vote-and-confirm.md § 3.5
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Confirm dialog", () => {
  test("Enter key in the name field does not open the dialog or show validation", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Focus 'Your name' (empty) and press Enter.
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
    await nameField.focus();
    await page.keyboard.press("Enter");

    // expect: No dialog, no error alert text, focus stays on the name field
    await expect(
      page.getByRole("dialog", { name: /lock in your vote/i }),
    ).toHaveCount(0);
    await expect(page.getByText(/could not cast/i)).toHaveCount(0);
    await expect(page.getByText(/add a name/i)).toHaveCount(0);
    await expect(nameField).toBeFocused();

    // 2. Fill name and select an option; press Enter in the name field.
    await nameField.fill("Sam");
    await page.getByRole("radio", { name: "Pepperoni" }).check();
    await nameField.focus();
    await page.keyboard.press("Enter");

    // expect: Still no dialog (Enter only submits from inside the options form or the cast button)
    await expect(
      page.getByRole("dialog", { name: /lock in your vote/i }),
    ).toHaveCount(0);
  });
});
