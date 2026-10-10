// spec: specs/04-vote-and-confirm.md § 7.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Failure and resilience", () => {
  test("500 from castVote shows an alert and retry succeeds with one vote", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Route castVote to fulfil the first request with status 500 then pass through.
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
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({
            error: {
              message: "Internal server error",
              code: -32603,
              data: { code: "INTERNAL_SERVER_ERROR", httpStatus: 500 },
            },
          }),
        });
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

    // expect: Dialog closes; alert 'Could not cast your vote. Try again.' appears
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText(/could not cast your vote/i)).toBeVisible();
    await expect(page.getByText(/try again/i)).toBeVisible();

    // expect: Focus returns to 'Cast my vote for Margherita'
    const castButton = page.getByRole("button", {
      name: /cast my vote for Margherita/i,
    });
    await expect(castButton).toBeFocused();

    // expect: Name 'Ada B' and the Margherita selection are kept
    await expect(page.getByRole("textbox", { name: "Your name" })).toHaveValue(
      "Ada B",
    );
    await expect(page.getByRole("radio", { name: "Margherita" })).toBeChecked();

    // 2. Cast again and confirm.
    await castButton.click();
    const dialog2 = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog2).toBeVisible();
    await dialog2.getByRole("button", { name: "Yes, cast it" }).click();

    // expect: Receipt 'Vote counted, Ada B' appears, the alert is gone, and exactly one vote exists for the token
    await expect(page.getByText(/vote counted, Ada B/i)).toBeVisible();
    await expect(page.getByText(/could not cast your vote/i)).toHaveCount(0);
    await expect(page.getByText("7 votes").first()).toBeVisible();
  });
});
