// spec: specs/04-vote-and-confirm.md § 5.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Returning voter", () => {
  test("Reload shows the already-voted state, not a ballot", async ({
    page,
    seedPoll,
    asVoter,
  }) => {
    // 1. Fixture: seedPoll default; asVoter(poll.id, poll.voters[1].token) (a voter for Pepperoni). Open votePath.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    // The Pepperoni voter is at index 3 (Detroit has 3 votes: voters[0,1,2], Pepperoni has 2: voters[3,4])
    const pepperoniVoter = poll.voters[3];
    expect(pepperoniVoter).toBeDefined();

    await asVoter(poll.id, pepperoniVoter?.token);
    await page.goto(poll.votePath);

    // expect: Page shows 'You backed Pepperoni' and 'Votes are final. The race is still on.' with the live race and a 'YOUR VOTE' marker
    await expect(page.getByText(/you backed Pepperoni/i)).toBeVisible();
    await expect(page.getByText(/votes are final/i)).toBeVisible();
    await expect(page.getByText(/YOUR VOTE/i)).toBeVisible();

    // expect: No ballot radios, no name field, no cast button
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Your name" })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("button", { name: /cast my vote/i }),
    ).toHaveCount(0);

    // 2. Cast fresh in a new voter, then reload.
    const poll2 = await seedPoll({
      title: "Fresh voter test",
      creatorName: "Morgan",
      options: ["A", "B"],
    });

    await page.goto(poll2.votePath);
    await page.getByRole("textbox", { name: "Your name" }).fill("Tester");
    await page
      .getByRole("group", { name: "Pick one" })
      .getByRole("radio", { name: "A" })
      .check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();

    await expect(page.getByText(/vote counted/i)).toBeVisible();

    // Reload
    await page.reload();

    // expect: After reload the same already-voted state ('You backed <option>') is shown; totals unchanged
    await expect(page.getByText(/you backed A/i)).toBeVisible();
  });
});
