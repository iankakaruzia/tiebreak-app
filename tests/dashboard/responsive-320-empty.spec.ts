// spec: specs/02-dashboard.md § 7.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Responsive", () => {
  test.fixme("[KNOWN GAP B20] 320px first-run empty state fits", async ({
    page,
    creator: _creator,
  }) => {
    // Fixture: creator owns 0 polls. Set viewport 320x700 and go to /dashboard.
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/dashboard");

    // expect: No horizontal scroll
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      )
      .toBeLessThanOrEqual(0);

    // expect: Heading 'Call it for the crew.', 'New poll' link and the three steps are visible and not clipped
    await expect(
      page.getByRole("heading", { level: 1, name: "Call it for the crew." }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByRole("link", { name: "New poll" }),
    ).toBeVisible();

    const list = page.getByRole("list").first();
    const items = list.getByRole("listitem");
    await expect(items).toHaveCount(3);
    for (const item of await items.all()) {
      await expect(item).toBeVisible();
    }

    // expect: Illustration is hidden
    await expect(page.getByTestId("empty-dashboard-illustration")).toBeHidden();
  });
});
