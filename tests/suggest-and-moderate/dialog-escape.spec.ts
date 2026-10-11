// spec: specs/05-suggest-and-moderate.md § 2.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggest dialog", () => {
  test("Escape closes the dialog and returns focus to the trigger", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      suggestionsEnabled: true,
      creatorName: "Morgan",
    });

    await page.goto(poll.votePath);

    const trigger = page.getByRole("button", {
      name: "Suggest something else",
    });
    await trigger.click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();

    const ideaInput = dialog.getByRole("textbox", { name: "Your idea" });
    await ideaInput.fill("Hawaiian");
    await page.keyboard.press("Escape");

    await expect(dialog).toHaveCount(0);

    await expect(trigger).toBeFocused();

    await expect(page.getByText(/waiting on/i)).toHaveCount(0);

    await trigger.click();
    await expect(dialog).toBeVisible();

    await expect(
      dialog.getByRole("textbox", { name: "Your idea" }),
    ).toHaveValue("Hawaiian");
  });
});
