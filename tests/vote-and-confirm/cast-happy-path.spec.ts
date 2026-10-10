// spec: specs/04-vote-and-confirm.md § 4.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Casting and receipt", () => {
  test("Cast a vote and see receipt, race and marker", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Name 'Sam', Face 3, Lilac, Pepperoni; open dialog; click 'Yes, cast it'.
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

    await page
      .getByRole("radiogroup", { name: "Pick a face" })
      .getByRole("radio", { name: "Face 3" })
      .click();
    await page
      .getByRole("radiogroup", { name: "Pick a colour" })
      .getByRole("radio", { name: "Lilac" })
      .click();
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("radio", { name: "Pepperoni" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();

    // expect: Heading 'Vote counted, Sam' with 'You picked Pepperoni' is shown and has keyboard focus
    await expect(page.getByText(/vote counted, Sam/i)).toBeVisible();
    await expect(page.getByText(/you picked Pepperoni/i)).toBeVisible();

    // The receipt heading / confirmation should be focused
    const receipt = page.getByRole("region", { name: "Your vote" });
    await expect(receipt).toBeFocused();

    // expect: Document title becomes 'You voted · Pizza night: what are we ordering? · Tiebreak'
    await expect(page).toHaveTitle(
      "You voted · Pizza night: what are we ordering? · Tiebreak",
    );

    // expect: Live race shows '7 votes', 'Detroit-style' with 'Suggested by Priya', Pepperoni with a 'YOUR VOTE' marker and 43%, Margherita 14% '1 vote', 'TIED FOR THE LEAD'
    await expect(page.getByText("7 votes").first()).toBeVisible();
    await expect(page.getByText("Suggested by Priya")).toBeVisible();
    await expect(page.getByText(/YOUR VOTE/i)).toBeVisible();
    await expect(page.getByText("43%").first()).toBeVisible();
    await expect(page.getByText("1 vote")).toBeVisible();
    await expect(page.getByText(/TIED FOR THE LEAD/i)).toBeVisible();

    // expect: Text about anonymity during voting is shown
    await expect(
      page.getByText(/who backed what stays hidden until voting closes/i),
    ).toBeVisible();
  });
});
