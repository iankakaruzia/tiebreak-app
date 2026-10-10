// spec: specs/04-vote-and-confirm.md § 9.1
// seed: tests/seed.voter.spec.ts
// bug: B1

import { expect, test } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme(// B1: Pick-up-to-N polls vote as single choice
  "[KNOWN GAP] Pick-up-to-N polls are single choice", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: seedPoll({type:'multi', maxChoices:2}). Open votePath.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      type: "multi",
      maxChoices: 2,
      options: [
        { label: "Detroit-style", votes: 2 },
        { label: "Pepperoni", votes: 1 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.goto(poll.votePath);

    // Spec: voter can pick up to 2 options (checkboxes, legend about picking up to 2)
    // [KNOWN GAP] Today: ballot is single-choice radios under 'Pick one'
    await expect(page.getByText(/pick up to 2/i)).toBeVisible(); // currently fails — shows 'Pick one'

    await expect(
      page.getByRole("checkbox", { name: "Detroit-style" }),
    ).toBeVisible(); // currently fails — shows radios

    await expect(
      page.getByRole("checkbox", { name: "Pepperoni" }),
    ).toBeVisible();
  });
});
