// spec: specs/05-suggest-and-moderate.md § 3.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Sending a suggestion", () => {
  test("Sending closes the dialog, announces and focuses the waiting message", async ({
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

    await dialog.getByRole("textbox", { name: "Your idea" }).fill("Hawaiian");
    await dialog.getByRole("button", { name: "Send suggestion" }).click();

    await expect(dialog).toHaveCount(0);

    await expect(
      page.getByText("Your suggestion “Hawaiian” is waiting on Morgan."),
    ).toBeVisible();

    await expect(
      page.getByRole("status").filter({
        hasText: "Suggestion sent. Morgan decides if it joins the ballot.",
      }),
    ).toBeVisible();

    const isFocused = await page.evaluate(() => {
      const el = document.activeElement;
      return (
        el !== null &&
        el !== document.body &&
        (el.textContent?.includes("Your suggestion") ?? false)
      );
    });
    expect(isFocused).toBe(true);
  });
});
