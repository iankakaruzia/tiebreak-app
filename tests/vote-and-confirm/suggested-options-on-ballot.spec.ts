// spec: specs/04-vote-and-confirm.md § 1.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("First view", () => {
  test("Pending suggestions never appear on the ballot; approved ones do", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: seedPoll with options [Detroit-style (approved suggestion), Pepperoni, Hawaiian (pending), Calzone (declined)].
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        {
          label: "Hawaiian",
          suggestedBy: "Kai",
          suggestionStatus: "pending",
        },
        {
          label: "Calzone",
          suggestedBy: "Noor",
          suggestionStatus: "declined",
        },
      ],
    });

    await page.goto(poll.votePath);

    // expect: Ballot radios are Detroit-style and Pepperoni only
    const pickOne = page.getByRole("group", { name: "Pick one" });
    await expect(pickOne).toBeVisible();
    const optionRadios = pickOne.getByRole("radio");
    await expect(optionRadios).toHaveCount(2);
    await expect(optionRadios.nth(0)).toHaveAccessibleName("Detroit-style");
    await expect(optionRadios.nth(1)).toHaveAccessibleName("Pepperoni");

    // expect: 'Hawaiian' and 'Calzone' appear nowhere in the page nor in the getVotePage options
    await expect(page.getByText("Hawaiian")).toHaveCount(0);
    await expect(page.getByText("Calzone")).toHaveCount(0);

    // 2. Select the approved suggestion Detroit-style, enter a name, cast and confirm.
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("radio", { name: "Detroit-style" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();

    // expect: Vote is accepted exactly like a creator option; receipt says 'You picked Detroit-style'
    await expect(page.getByText(/vote counted/i)).toBeVisible();
    await expect(page.getByText("You picked Detroit-style")).toBeVisible();
  });
});
