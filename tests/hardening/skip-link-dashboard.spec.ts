// spec: specs/08-hardening.md § 8.4
// seed: tests/seed.spec.ts
// bug: B35

import { expect, test } from "../fixtures";
import { focusIsInside, knownBug, knownBugTest, tabTo } from "./helpers";

test.describe("Keyboard and focus: creator", () => {
  knownBugTest(
    "Skip link on dashboard works",
    knownBug(
      "B35: the dashboard main is not focusable either, so the skip link leaves focus on the link",
    ),
    async ({ page, creator, seedPoll }) => {
      await seedPoll({
        creatorId: creator.id,
        creatorName: creator.name,
        options: [{ label: "Tacos", votes: 2 }, "Ramen"],
      });
      await page.goto("/dashboard");
      const main = page.getByRole("main");
      await expect(
        main.getByRole("link", { name: "View live results" }),
      ).toBeVisible();

      await tabTo(page, page.getByRole("link", { name: "Skip to content" }));
      await page.keyboard.press("Enter");

      await expect(page).toHaveURL(/#main-content$/);
      await expect(main).toHaveAttribute("id", "main-content");
      await expect(main).toBeFocused();

      await page.keyboard.press("Tab");
      expect(await focusIsInside(main)).toBe(true);
      const firstControl = main.getByRole("link").or(main.getByRole("button"));
      await expect(firstControl.first()).toBeFocused();
    },
  );
});
