// spec: specs/04-vote-and-confirm.md § 7.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Failure and resilience", () => {
  test("Network drop on cast shows the same recovery path", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Abort the first castVote request (route.abort('failed')).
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

    let callCount = 0;
    await page.route("**/api/trpc/polls.castVote**", async (route) => {
      callCount++;
      if (callCount === 1) {
        await route.abort("failed");
      } else {
        await route.continue();
      }
    });

    await page.getByRole("textbox", { name: "Your name" }).fill("Ada B");
    await page.getByRole("radio", { name: "Margherita" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();

    // expect: Same alert, dialog closed, focus on the cast button, form kept; no vote in the DB
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText(/could not cast your vote/i)).toBeVisible();

    // expect: Focus returns to the cast button
    const castButton = page.getByRole("button", {
      name: /cast my vote for Margherita/i,
    });
    await expect(castButton).toBeFocused();

    // expect: Form values kept
    await expect(page.getByRole("textbox", { name: "Your name" })).toHaveValue(
      "Ada B",
    );
    await expect(page.getByRole("radio", { name: "Margherita" })).toBeChecked();

    // 2. Remove the abort and retry.
    await castButton.click();
    const dialog2 = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog2).toBeVisible();
    await dialog2.getByRole("button", { name: "Yes, cast it" }).click();

    // expect: Vote recorded once
    await expect(page.getByText(/vote counted, Ada B/i)).toBeVisible();
  });
});
