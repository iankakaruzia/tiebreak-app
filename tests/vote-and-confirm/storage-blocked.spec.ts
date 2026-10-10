// spec: specs/04-vote-and-confirm.md § 7.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Failure and resilience", () => {
  test("localStorage blocked: page loads and voter can cast once", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. addInitScript making Storage.prototype.getItem/setItem throw. Open votePath.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    // Make Storage.prototype.getItem/setItem throw
    await page.addInitScript(() => {
      const throwStorage = () => {
        throw new DOMException("QuotaExceededError", "SecurityError");
      };
      Storage.prototype.getItem =
        throwStorage as typeof Storage.prototype.getItem;
      Storage.prototype.setItem = throwStorage;
    });

    await page.goto(poll.votePath);

    // expect: The ballot renders (no crash)
    await expect(page.getByRole("heading", { name: poll.title })).toBeVisible();
    await expect(page.getByRole("group", { name: "Pick one" })).toBeVisible();

    // 2. Fill the form and cast.
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("radio", { name: "Pepperoni" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();

    // expect: Vote is accepted once and the receipt is shown in this visit
    // The app falls back to an in-memory token when localStorage is blocked
    await expect(page.getByText(/vote counted/i)).toBeVisible();

    // Note: reload may offer a fresh ballot since the token is not persisted
    // This is documented behaviour when localStorage is blocked
  });
});
