import { expect, test } from "../fixtures";

test.describe("Auth screens", () => {
  test.fixme("[KNOWN GAP] Login and signup have page-specific titles", async ({
    page,
  }) => {
    await page.goto("/login");
    await expect(page).toHaveTitle("Log in · Tiebreak");

    await page.goto("/signup");
    await expect(page).toHaveTitle("Sign up · Tiebreak");
  });
});
