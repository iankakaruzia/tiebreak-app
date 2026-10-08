import { expect, test } from "../fixtures";

test.describe("Auth screens", () => {
  test.fixme("[KNOWN GAP] 'Try as guest' on login and signup opens the guest dashboard", async ({
    page,
  }) => {
    for (const path of ["/login", "/signup"]) {
      await page.goto(path);
      await page
        .getByRole("main")
        .getByRole("link", { name: "Try as guest" })
        .click();
      await expect(page).toHaveURL(/\/dashboard\?guest=1$/);
      await expect(
        page.getByRole("heading", { name: "Morgan's polls" }),
      ).toBeVisible();
    }
  });
});
