// spec: specs/05-suggest-and-moderate.md § 9.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Responsive (voter)", () => {
  test("Suggest dialog is usable at 320px width", async ({
    page,
    seedPoll,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });

    const poll = await seedPoll({
      suggestionsEnabled: true,
      creatorName: "Morgan",
    });

    await page.goto(poll.votePath);

    await page.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();

    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(scrollWidth).toBeLessThanOrEqual(320);

    const ideaInput = dialog.getByRole("textbox", { name: "Your idea" });
    const nameInput = dialog.getByRole("textbox", { name: "Your name" });
    const sendButton = dialog.getByRole("button", { name: "Send suggestion" });
    const cancelButton = dialog.getByRole("button", { name: "Cancel" });

    await expect(ideaInput).toBeVisible();
    await expect(nameInput).toBeVisible();
    await expect(sendButton).toBeVisible();
    await expect(cancelButton).toBeVisible();

    await ideaInput.fill("Pho");
    const sendBox = await sendButton.boundingBox();
    expect(sendBox?.height).toBeGreaterThanOrEqual(44);
    const cancelBox = await cancelButton.boundingBox();
    expect(cancelBox?.height).toBeGreaterThanOrEqual(44);

    await page.setViewportSize({ width: 320, height: 400 });
    await ideaInput.focus();
    const ideaBox = await ideaInput.boundingBox();
    expect(ideaBox?.y).toBeLessThanOrEqual(400);

    await page.setViewportSize({ width: 320, height: 640 });
    await dialog.getByRole("button", { name: "Send suggestion" }).click();

    const waitingMsg = page.getByText(
      /your suggestion .* is waiting on Morgan\./,
    );
    await expect(waitingMsg).toBeVisible();

    const scrollWidthAfter = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(scrollWidthAfter).toBeLessThanOrEqual(320);
  });
});
