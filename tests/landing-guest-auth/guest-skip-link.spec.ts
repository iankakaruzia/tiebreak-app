import { expect, test } from "../fixtures";

test.describe("Guest dashboard", () => {
  test.fixme("[KNOWN GAP] Guest dashboard has a skip link", async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName === "webkit",
      "Safari does not Tab to links by default",
    );

    await page.goto("/dashboard?guest=1");
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: /^Skip to/i });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    await expect(skipLink).toHaveAttribute("href", /^#main/);
  });
});
