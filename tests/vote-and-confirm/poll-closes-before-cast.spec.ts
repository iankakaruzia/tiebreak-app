// spec: specs/04-vote-and-confirm.md § 7.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Failure and resilience", () => {
  test("Poll closes between page load and cast", async ({ page, seedPoll }) => {
    // 1. Fixture: seedPoll with closesInMs ~ 4000. Load votePath, fill name, select an option, wait for the deadline to pass, open dialog and confirm.
    const now = Date.now();
    const deadline = now + 10_000 + 250;
    const poll = await seedPoll({
      now,
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      closesInMs: 10_000,
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.goto(poll.votePath);

    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("radio", { name: "Pepperoni" }).check();

    await page.waitForFunction(
      (deadlineTimestamp) => Date.now() >= deadlineTimestamp,
      deadline,
    );

    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();

    // expect: Server answers 409 'Poll is closed'; the voter sees the failure alert
    await expect(page.getByText(/could not cast your vote/i)).toBeVisible();

    // A reload shows the closed/settled view instead of a ballot
    await page.reload();
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /cast my vote/i }),
    ).toHaveCount(0);
  });
});
