// spec: specs/05-suggest-and-moderate.md § 2.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggest dialog", () => {
  test("Focus is trapped and cycles through the dialog controls", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      suggestionsEnabled: true,
      creatorName: "Morgan",
    });

    await page.goto(poll.votePath);
    await page.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();

    const ideaInput = dialog.getByRole("textbox", { name: "Your idea" });
    const nameInput = dialog.getByRole("textbox", { name: "Your name" });
    const cancelButton = dialog.getByRole("button", { name: "Cancel" });

    await expect(ideaInput).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(nameInput).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(cancelButton).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(ideaInput).toBeFocused();

    const focusedIsInDialog = await page.evaluate(() => {
      const focused = document.activeElement;
      const dialog = document.querySelector("[role='dialog']");
      return dialog ? dialog.contains(focused) : false;
    });
    expect(focusedIsInDialog).toBe(true);

    await page.keyboard.press("Shift+Tab");
    await expect(cancelButton).toBeFocused();
  });
});
