// spec: specs/08-hardening.md § 7.5
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  castButton,
  expectFocusTrappedIn,
  suggestDialog,
  tabTo,
} from "./helpers";

test.describe("Keyboard and focus: voter", () => {
  test("Suggest dialog is keyboard operable", async ({ page, seedPoll }) => {
    const poll = await seedPoll({
      suggestionsEnabled: true,
      creatorName: "Morgan",
    });
    await page.goto(poll.votePath);
    await expect(castButton(page)).toBeVisible();

    const trigger = page.getByRole("button", {
      name: "Suggest something else",
    });
    const dialog = suggestDialog(page);

    await tabTo(page, trigger);
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("textbox", { name: "Your idea" }),
    ).toBeFocused();
    await expectFocusTrappedIn(dialog, [
      "Tab",
      "Tab",
      "Tab",
      "Tab",
      "Shift+Tab",
      "Shift+Tab",
    ]);

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(
      dialog.getByRole("textbox", { name: "Your idea" }),
    ).toBeFocused();
    await page.keyboard.type("Pho");
    await page.keyboard.press("Tab");
    await expect(
      dialog.getByRole("textbox", { name: "Your name" }),
    ).toBeFocused();
    await page.keyboard.type("Riley");
    await page.keyboard.press("Tab");
    await expect(
      dialog.getByRole("button", { name: "Send suggestion" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByText("Your suggestion “Pho” is waiting on Morgan."),
    ).toBeVisible();
  });
});
