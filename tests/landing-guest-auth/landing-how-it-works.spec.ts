import { expect, test } from "../fixtures";

test.describe("Landing page", () => {
  test("Landing explains how it works in three beats", async ({ page }) => {
    await page.goto("/");
    const region = page.getByRole("region", { name: "How it works" });
    await expect(region).toBeVisible();
    const items = region.getByRole("list").getByRole("listitem");
    await expect(items).toHaveCount(3);

    await expect(
      items.nth(0).getByRole("heading", { level: 2, name: "Share one link" }),
    ).toBeVisible();
    await expect(items.nth(0)).toContainText("Voters need no account.");

    await expect(
      items.nth(1).getByRole("heading", { level: 2, name: "Vote with a face" }),
    ).toBeVisible();
    await expect(
      items
        .nth(1)
        .getByText(
          "Pick a name, a face and an option. One vote each, and it’s final.",
        ),
    ).toBeVisible();

    await expect(
      items.nth(2).getByRole("heading", { level: 2, name: "Get a reveal" }),
    ).toBeVisible();
    await expect(items.nth(2)).toContainText("live race");
    await expect(items.nth(2)).toContainText(
      "Who backed what opens up when you close it.",
    );
  });
});
