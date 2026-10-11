// spec: specs/04-vote-and-confirm.md § 5.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Returning voter", () => {
  test("Second tab in the same browser is already voted", async ({
    page,
    context,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Cast a vote in tab 1, then open votePath in a new tab of the same context.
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
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();

    await expect(page.getByText(/vote counted/i)).toBeVisible();

    // Open the same vote URL in a new tab with the same browser context (shares localStorage)
    const tab2 = await context.newPage();
    await tab2.goto(poll.votePath);

    // expect: Tab 2 shows 'You backed <option>' and no ballot; total counts one more vote than seeded
    await expect(tab2.getByText(/you backed Pepperoni/i)).toBeVisible();
    await expect(tab2.getByRole("radio")).toHaveCount(0);
    await expect(
      tab2.getByRole("button", { name: /cast my vote/i }),
    ).toHaveCount(0);

    // Total vote count should be 7 (6 seeded + 1 new)
    await expect(tab2.getByText("7 votes").first()).toBeVisible();

    await tab2.close();
  });
});
