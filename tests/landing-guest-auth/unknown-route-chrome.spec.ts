import { expect, test } from "../fixtures";

test.describe("Route protection", () => {
  test.fixme("[KNOWN GAP] Unknown routes use designed chrome, not the scaffold header", async ({
    page,
  }) => {
    await page.goto("/nope");
    await expect(page.getByRole("link", { name: "Home" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Dashboard" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Sign In" })).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Tiebreak home", exact: true }),
    ).toHaveAttribute("href", "/");
  });
});
