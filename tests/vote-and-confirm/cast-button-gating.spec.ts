// spec: specs/04-vote-and-confirm.md § 2.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Identity and ballot", () => {
  test("Cast button is disabled until both a name and an option exist", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Click the disabled 'Cast my vote' button with nothing filled.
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

    const castButton = page.getByRole("button", { name: /cast my vote/i });
    await expect(castButton).toBeDisabled();

    // Click the disabled button - nothing should happen (use force since button is disabled)
    await castButton.click({ force: true });

    // expect: Nothing happens; no dialog opens; no error text appears
    await expect(
      page.getByRole("dialog", { name: /lock in your vote/i }),
    ).toHaveCount(0);
    // No error-specific text should appear
    await expect(page.getByText(/could not cast/i)).toHaveCount(0);
    await expect(page.getByText(/error/i)).toHaveCount(0);

    // 2. Fill 'Your name' with 'Sam' only.
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");

    // expect: Button is still disabled with text 'Cast my vote'
    await expect(castButton).toBeDisabled();
    await expect(castButton).toHaveText("Cast my vote");

    // 3. Clear the name, select 'Pepperoni' only.
    await page.getByRole("textbox", { name: "Your name" }).fill("");
    await page.getByRole("radio", { name: "Pepperoni" }).check();

    // expect: Button is still disabled
    await expect(castButton).toBeDisabled();

    // 4. Fill 'Sam' again.
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");

    // expect: Button is enabled and its text is 'Cast my vote for Pepperoni'
    await expect(castButton).toBeEnabled();
    await expect(castButton).toHaveText("Cast my vote for Pepperoni");
  });
});
