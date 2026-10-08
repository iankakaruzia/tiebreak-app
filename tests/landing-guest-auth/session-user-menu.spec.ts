import { expect, test } from "../fixtures";

test.describe("Creator session", () => {
  test("User menu shows name and email", async ({ page, creator }) => {
    await page.goto("/dashboard");
    const menuButton = page.getByRole("button", { name: creator.name });
    await menuButton.click();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");
    const menu = page.getByRole("menu", { name: creator.name });
    await expect(menu).toBeVisible();
    const group = menu.getByRole("group", { name: "My Account" });
    await expect(
      group.getByRole("menuitem", { name: creator.email, exact: true }),
    ).toBeVisible();
    await expect(
      group.getByRole("menuitem", { name: "Sign Out" }),
    ).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await expect(menuButton).toBeFocused();
  });
});
