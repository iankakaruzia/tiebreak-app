// spec: specs/04-vote-and-confirm.md § 3.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Confirm dialog", () => {
  test("Focus is trapped inside the dialog", async ({ page, seedPoll }) => {
    // 1. Fixture: default open poll. Open the confirm dialog.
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

    // expect: Initial focus is on 'Yes, cast it'
    const yesCastIt = dialog.getByRole("button", { name: "Yes, cast it" });
    const goBack = dialog.getByRole("button", { name: "Go back" });
    await expect(yesCastIt).toBeFocused();

    // Press Tab three times — cycles Yes -> Go back -> Yes -> Go back
    await page.keyboard.press("Tab");
    // expect: Focus moves to Go back
    await expect(goBack).toBeFocused();

    await page.keyboard.press("Tab");
    // expect: Focus wraps back to Yes, cast it
    await expect(yesCastIt).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(goBack).toBeFocused();

    // Press Shift+Tab three times — cycles in reverse
    await page.keyboard.press("Shift+Tab");
    await expect(yesCastIt).toBeFocused();

    await page.keyboard.press("Shift+Tab");
    await expect(goBack).toBeFocused();

    await page.keyboard.press("Shift+Tab");
    await expect(yesCastIt).toBeFocused();

    // expect: Focus never lands on the name field, faces, options or page behind the dialog
    // Verify by checking the currently focused element is inside the dialog
    const focusedIsInDialog = await page.evaluate(() => {
      const focused = document.activeElement;
      const dialog = document.querySelector("[role='dialog']");
      return dialog ? dialog.contains(focused) : false;
    });
    expect(focusedIsInDialog).toBe(true);
  });
});
