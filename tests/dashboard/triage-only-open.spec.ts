// spec: specs/02-dashboard.md § 2.6
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

test.describe("Triage", () => {
  test("Only open polls: no Settled section", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 3 open polls closing in 1h, 5h, 2 days and 0 settled polls.
    await seedPoll({ creatorId: creator.id, closesInMs: HOUR });
    await seedPoll({ creatorId: creator.id, closesInMs: 5 * HOUR });
    await seedPoll({ creatorId: creator.id, closesInMs: 2 * DAY });

    await page.goto("/dashboard");

    // expect: Counts line reads '3 open · 0 settled'
    await expect(page.getByText("3 open · 0 settled")).toBeVisible();

    // expect: 'Needs you' and 'Still open' are visible
    await expect(page.getByRole("region", { name: "Needs you" })).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Still open" }),
    ).toBeVisible();

    // expect: No visible 'Settled' heading (a screen-reader-only 'No settled polls' note exists)
    await expect(page.getByRole("region", { name: "Settled" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Settled" })).toHaveCount(0);

    // Confirm the SR-only fallback element exists
    await expect(page.getByText("No settled polls")).toBeAttached();

    // Click header 'Closed' link (viewport 1280px).
    await page.setViewportSize({ width: 1280, height: 800 });
    const closedLink = page
      .getByRole("navigation", { name: "Dashboard" })
      .getByRole("link", { name: "Closed" });
    await closedLink.click();

    // expect: URL hash becomes #settled; page does not error
    await expect(page).toHaveURL(/#settled$/);
  });
});
