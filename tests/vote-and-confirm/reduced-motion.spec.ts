// spec: specs/04-vote-and-confirm.md § 8.5
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Layout and accessibility", () => {
  test("Reduced motion is respected", async ({ page, seedPoll }) => {
    // 1. Fixture: default open poll. emulateMedia reducedMotion 'reduce'. Open the dialog and cast.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(poll.votePath);

    // expect: No transitions/animations longer than ~0.01s on selection
    // Check computed animation-duration and transition-duration on key elements after an interaction
    await page.getByRole("radio", { name: "Pepperoni" }).click();

    const optionDuration = await page.evaluate(() => {
      const el = document.querySelector('[role="radio"]');
      if (!el) return 0;
      const style = window.getComputedStyle(el);
      return Math.max(
        Number.parseFloat(style.animationDuration) || 0,
        Number.parseFloat(style.transitionDuration) || 0,
      );
    });
    // expect: Durations near 0 (0s or 0.01s max) with reduced motion
    expect(optionDuration).toBeLessThanOrEqual(0.01);

    // Open dialog and check animation duration
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();

    const dialogDuration = await dialog.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return Math.max(
        Number.parseFloat(style.animationDuration) || 0,
        Number.parseFloat(style.transitionDuration) || 0,
      );
    });
    expect(dialogDuration).toBeLessThanOrEqual(0.01);

    // Cast and check race bars
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();
    await expect(page.getByText(/vote counted/i)).toBeVisible();

    // expect: Behaviour is otherwise identical (receipt shows)
    await expect(page.getByText(/vote counted, Sam/i)).toBeVisible();
  });
});
