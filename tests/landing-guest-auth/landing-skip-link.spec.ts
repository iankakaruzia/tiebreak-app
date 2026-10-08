import { expect, test } from "../fixtures";

test.describe("Landing page", () => {
  test("Landing skip link and keyboard order", async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName === "webkit",
      "Safari does not Tab to links by default",
    );

    await page.goto("/");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await page.keyboard.press("Tab");
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    await expect(skipLink).toHaveAttribute("href", "#main-content");

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);
    await expect(page.getByRole("main")).toHaveAttribute("id", "main-content");
    await expect(page.getByRole("main")).toBeInViewport();

    // Drop the #main-content hash first, or Tab starts from main and skips the skip link.
    await page.goto("/");
    await page.reload();
    const nav = page.getByRole("navigation", { name: "Primary" });
    const focusOrder = [
      skipLink,
      nav.getByRole("link", { name: "Tiebreak home" }),
      nav.getByRole("link", { name: "Log in" }),
      nav.getByRole("link", { name: "Sign up" }),
      page.getByRole("link", { name: "Try as guest" }).first(),
      page.getByRole("main").getByRole("link", { name: "Sign up" }),
    ];
    for (const link of focusOrder) {
      await page.keyboard.press("Tab");
      await expect(link).toBeFocused();
      await expect(link).toHaveCSS("outline-style", "solid");
      await expect(link).not.toHaveCSS("outline-width", "0px");
    }
  });
});
