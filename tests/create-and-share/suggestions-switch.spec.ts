// spec: specs/03-create-and-share.md § 4.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Poll type and suggestions", () => {
  test("Suggestions switch toggles with keyboard and mouse", async ({
    page,
    creator: _creator,
  }) => {
    // 1. Starting state: signed-in creator on /polls/new.
    await page.goto("/polls/new");

    const sw = page.getByRole("switch", { name: "Let voters suggest options" });

    // expect: aria-checked="true"; helper text visible
    await expect(sw).toHaveAttribute("aria-checked", "true");
    await expect(
      page.getByText(
        "Suggestions land with you first — nothing hits the ballot until you approve it.",
      ),
    ).toBeVisible();

    // 2. Focus it with Tab and press Space → toggles false
    await sw.focus();
    await expect(sw).toBeFocused();
    await page.keyboard.press("Space");
    await expect(sw).toHaveAttribute("aria-checked", "false");

    // Press Enter → toggles true
    await page.keyboard.press("Enter");
    await expect(sw).toHaveAttribute("aria-checked", "true");

    // Click it → toggles false
    await sw.click();
    await expect(sw).toHaveAttribute("aria-checked", "false");

    // expect: focus ring stays visible (switch keeps focus after click)
    await expect(sw).toBeFocused();
  });
});
