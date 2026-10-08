import { expect, test } from "../fixtures";

test.describe("Guest dashboard", () => {
  test("Guest dashboard 'Back to Tiebreak' returns to landing", async ({
    page,
  }) => {
    await page.goto("/dashboard?guest=1");
    await page.getByRole("link", { name: "Back to Tiebreak" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Stop the group chat going in circles",
      }),
    ).toBeVisible();
  });
});
