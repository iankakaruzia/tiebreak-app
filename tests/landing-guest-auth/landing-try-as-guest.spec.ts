import { expect, test } from "../fixtures";

test.describe("Landing page", () => {
  test("Both 'Try as guest' links open the guest dashboard", async ({
    page,
  }) => {
    await page.goto("/");
    const guestLinks = page.getByRole("link", { name: "Try as guest" });
    await expect(guestLinks).toHaveCount(2);
    await expect(guestLinks.nth(0)).toHaveAttribute(
      "href",
      "/dashboard?guest=1",
    );
    await expect(guestLinks.nth(1)).toHaveAttribute(
      "href",
      "/dashboard?guest=1",
    );

    await guestLinks.first().click();
    await expect(page).toHaveURL(/\/dashboard\?guest=1$/);
    await expect(
      page.getByRole("heading", { name: "Morgan's polls" }),
    ).toBeVisible();

    await page.goto("/");
    await page
      .getByRole("region", { name: "Guest mode" })
      .getByRole("link", { name: "Try as guest" })
      .click();
    await expect(page).toHaveURL(/\/dashboard\?guest=1$/);
    await expect(
      page.getByRole("heading", { name: "Morgan's polls" }),
    ).toBeVisible();
  });
});
