// spec: specs/07-close-and-reveal.md § 4.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Closed-poll enforcement (public)", () => {
  test("A pending suggestion at close is excluded from the results", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
        { label: "Pho", suggestedBy: "Sam", suggestionStatus: "pending" },
      ],
    });

    await page.goto(poll.votePath);

    await expect(page.getByText("Pho")).toHaveCount(0);

    await expect(page.getByText(/3 votes in/)).toBeVisible();
    const fullResults = page.getByRole("region", { name: "Full results" });
    await expect(fullResults.getByText("Ramen")).toBeVisible();
    await expect(fullResults.getByText("Pho")).toHaveCount(0);
  });
});
