import { expect, test } from "../fixtures";

test.describe("Auth screens", () => {
  test.fixme("[KNOWN GAP] Auth screens have a skip link", async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName === "webkit",
      "Safari does not Tab to links by default",
    );

    for (const path of ["/login", "/signup"]) {
      await page.goto(path);
      await page.keyboard.press("Tab");

      const skipLink = page.getByRole("link", { name: /skip to/i });
      await expect(skipLink).toBeFocused();
      await expect(skipLink).toBeVisible();

      const target = await skipLink.getAttribute("href");
      expect(target).toMatch(/^#.+/);
      await expect(page.getByRole("main")).toHaveAttribute(
        "id",
        (target ?? "").slice(1),
      );
    }
  });
});
