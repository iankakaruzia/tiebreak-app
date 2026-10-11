// spec: specs/08-hardening.md § 7.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { focusIsInside } from "./helpers";

test.describe("Keyboard and focus: voter", () => {
  test("Skip link on landing and create form works", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport();

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);
    const main = page.getByRole("main");
    await expect(main).toBeInViewport();

    await page.keyboard.press("Tab");
    expect(await focusIsInside(main)).toBe(true);
  });
});
