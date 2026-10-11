// spec: specs/05-suggest-and-moderate.md § 4.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggestion rules", () => {
  test("Duplicate of a ballot option is rejected case-insensitively and trimmed", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      options: ["Tacos", "Ramen", "Burgers"],
      suggestionsEnabled: true,
    });

    await page.goto(poll.votePath);

    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();

    const ideaInput = dialog.getByRole("textbox", { name: "Your idea" });
    await ideaInput.fill("  TACOS ");
    await dialog.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await ideaInput.press("Enter");

    const alert = dialog.getByRole("alert").filter({
      hasText: "That one is already on the ballot.",
    });
    await expect(alert).toBeVisible();

    const describedBy = await ideaInput.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();

    await expect(dialog).toBeVisible();
    await expect(ideaInput).toBeFocused();

    await expect(page.getByText(/is waiting on/)).toHaveCount(0);

    await ideaInput.fill("Pho");
    await dialog.getByRole("button", { name: "Send suggestion" }).click();

    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByText("Your suggestion “Pho” is waiting on Casey Tester."),
    ).toBeVisible();
  });
});
