// spec: specs/04-vote-and-confirm.md § 9.2
// seed: tests/seed.voter.spec.ts
// bug: B5

import { expect, test } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme(// B5: Vote-page validation messages are unreachable for mouse and touch users
  "[KNOWN GAP] Validation errors are unreachable for mouse and touch users", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Try to trigger validation.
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

    // Click the disabled cast button (nothing happens today)
    const castButton = page.getByRole("button", { name: /cast my vote/i });
    await castButton.click({ force: true });

    // Spec requires 'Add a name so the crew knows who voted'
    await expect(
      page.getByText(/add a name so the crew knows who voted/i),
    ).toBeVisible(); // [KNOWN GAP] button is disabled, so this never fires

    // Press Enter in the empty name field — spec expects validation
    const nameField = page.getByRole("textbox", { name: "Your name" });
    await nameField.focus();
    await page.keyboard.press("Enter");

    // [KNOWN GAP] Today: no dialog, no alert, focus stays
    // When fixed, expect validation message with focus on the first invalid field
    await expect(page.getByText(/add a name/i)).toBeVisible();

    // Submit the options form via Enter on a focused option while name is empty
    await page.getByRole("radio", { name: "Pepperoni" }).focus();
    await page.keyboard.press("Enter");

    await expect(
      page.getByText(/pick an option before you cast/i),
    ).toBeVisible(); // [KNOWN GAP] unreachable in practice
  });
});
