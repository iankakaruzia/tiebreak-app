// spec: specs/02-dashboard.md § 4.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Navigation", () => {
  test("Skip link moves focus to main content", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 1 open poll.
    await seedPoll({ creatorId: creator.id, closesInMs: HOUR });
    await page.goto("/dashboard");

    const skipLink = page.getByRole("link", { name: "Skip to content" });
    // Press Tab until focus lands on 'Skip to content'.
    for (let attempt = 0; attempt < 10; attempt++) {
      if (
        await skipLink.evaluate((element) => element === document.activeElement)
      ) {
        break;
      }
      await page.keyboard.press("Tab");
    }

    // expect: Link 'Skip to content' with href #main-content is visible when focused
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    await expect(skipLink).toHaveAttribute("href", "#main-content");

    // Press Enter.
    await page.keyboard.press("Enter");

    // expect: URL hash is #main-content and main (id main-content) is in view
    await expect(page).toHaveURL(/#main-content$/);
    const main = page.getByRole("main");
    await expect(main).toBeInViewport();
  });
});
