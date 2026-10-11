// spec: specs/05-suggest-and-moderate.md § 2.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggest dialog", () => {
  test("Dialog opens as a modal with title, explanation and idea focused", async ({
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
    await expect(dialog).toHaveAttribute("aria-modal", "true");

    await expect(
      dialog.getByText(
        "Morgan decides if it joins the ballot. If it does, it starts at 0 votes.",
      ),
    ).toBeVisible();

    await expect(
      dialog.getByRole("textbox", { name: "Your idea" }),
    ).toBeFocused();

    await expect(
      dialog.getByRole("textbox", { name: "Your name" }),
    ).toHaveValue("Riley");

    await expect(
      dialog.getByRole("button", { name: "Send suggestion" }),
    ).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeEnabled();
  });
});
