import { expect, test } from "../fixtures";

test.describe("Landing page", () => {
  test("Landing log in and sign up links route correctly", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
    await expect(nav.getByRole("link", { name: "Sign up" })).toHaveAttribute(
      "href",
      "/signup",
    );

    await nav.getByRole("link", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();

    await page.goto("/");
    await page.getByRole("link", { name: "Sign up" }).nth(1).click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(page.getByRole("heading", { name: "Sign up" })).toBeVisible();

    await page.goto("/");
    const signUpLinks = page.getByRole("link", { name: "Sign up" });
    await expect(signUpLinks).toHaveCount(2);
    await expect(signUpLinks.nth(0)).toHaveAttribute("href", "/signup");
    await expect(signUpLinks.nth(1)).toHaveAttribute("href", "/signup");
  });
});
