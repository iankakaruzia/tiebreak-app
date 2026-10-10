// spec: specs/03-create-and-share.md § 5.6
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const TITLES = [
  "Pizza",
  "What should we order for the whole team on Friday night before the big game?",
  'Weekend hike? 🥾 — "where" & when!',
  "<script>alert(1)</script>",
  "A".repeat(120),
] as const;

test.describe("Share step", () => {
  for (const title of TITLES) {
    test(`Titles of any shape render on the share step without breaking layout — "${title.slice(0, 40)}"`, async ({
      page,
      creator: _creator,
    }) => {
      // Starting state: signed-in creator on /polls/new. Create a poll with the given title.
      await page.goto("/polls/new");
      await page.locator("#poll-title").fill(title);
      await page.locator("#option-0").fill("A");
      await page.locator("#option-1").fill("B");
      await page.getByRole("button", { name: "Create poll" }).click();

      // expect: Share step h1 shows the title text verbatim (no script injection)
      await expect(page.getByText("Poll created")).toBeVisible();
      const h1 = page.getByRole("heading", { level: 1 });
      // Ensure no dialog popped (for the <script> title)
      await expect(page.getByRole("dialog")).toHaveCount(0);

      // Verify the text is the raw title string (HTML not interpreted)
      const h1Text = await h1.textContent();
      expect(h1Text?.trim()).toBe(title);

      // expect: No horizontal overflow at 1280px
      await page.setViewportSize({ width: 1280, height: 800 });
      const scrollWidth = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(scrollWidth).toBeLessThanOrEqual(1280);

      // expect: Share URL and Copy link stay visible and operable
      await expect(page.getByTestId("poll-share-url")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Copy link" }),
      ).toBeVisible();
    });
  }
});
