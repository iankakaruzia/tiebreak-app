// spec: specs/05-suggest-and-moderate.md § 2.5
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggest dialog", () => {
  test("Send is disabled until both idea and name are filled", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      suggestionsEnabled: true,
      creatorName: "Morgan",
    });

    await page.goto(poll.votePath);

    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();

    const ideaInput = dialog.getByRole("textbox", { name: "Your idea" });
    const nameInput = dialog.getByRole("textbox", { name: "Your name" });
    const sendButton = dialog.getByRole("button", { name: "Send suggestion" });

    await expect(sendButton).toBeDisabled();

    await ideaInput.fill("Pho");
    await expect(sendButton).toBeDisabled();

    await nameInput.fill("Riley");
    await expect(sendButton).toBeEnabled();

    await ideaInput.fill("   ");
    await expect(sendButton).toBeDisabled();

    await ideaInput.fill("Pho");
    await nameInput.fill("");
    await expect(sendButton).toBeDisabled();
  });
});
