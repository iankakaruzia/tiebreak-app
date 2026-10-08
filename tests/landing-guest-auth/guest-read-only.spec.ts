import { expect, test } from "../fixtures";

test.describe("Guest dashboard", () => {
  test("Guest dashboard is read-only", async ({ page }) => {
    await page.goto("/dashboard?guest=1");
    const body = page.getByRole("main");
    await expect(
      page.getByRole("heading", { level: 1, name: "Morgan's polls" }),
    ).toBeVisible();

    await expect(body.getByRole("link", { name: "New poll" })).toHaveCount(0);
    await expect(body.locator('a[href*="/polls/new"]')).toHaveCount(0);
    await expect(
      body.getByRole("button", {
        name: /Approve|Decline|Copy link|Close poll|Delete/,
      }),
    ).toHaveCount(0);
    await expect(body.getByRole("button")).toHaveCount(0);
    await expect(body.locator("input, textarea, select, form")).toHaveCount(0);
    await expect(body.getByRole("textbox")).toHaveCount(0);

    const links = body.getByRole("link");
    await expect(links).toHaveCount(1);
    await expect(links.first()).toHaveAccessibleName("Back to Tiebreak");
    await expect(links.first()).toHaveAttribute("href", "/");
  });
});
