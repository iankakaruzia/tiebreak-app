// spec: specs/04-vote-and-confirm.md § 9.3
// seed: tests/seed.voter.spec.ts
// bug: B26

import { expect, test } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme(// B26: Page titles are generic or show a raw id — vote page reads "Cast your vote · <uuid> · Tiebreak"
  "[KNOWN GAP] Tab title shows the raw poll id", async ({ page, seedPoll }) => {
    // 1. Fixture: default open poll. Read document.title on first view.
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

    // Spec: title uses the poll title
    await expect(page).toHaveTitle(
      "Cast your vote · Pizza night: what are we ordering? · Tiebreak",
    ); // [KNOWN GAP] Today: 'Cast your vote · <uuid> · Tiebreak'

    // The raw UUID should NOT appear in the title
    await expect(page).not.toHaveTitle(new RegExp(poll.id));
  });
});
