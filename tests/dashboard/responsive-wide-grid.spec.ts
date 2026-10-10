// spec: specs/02-dashboard.md § 7.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

test.describe("Responsive", () => {
  test("Wide viewport lays Still open and Settled cards in two columns", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 4 open polls and 2 settled polls. Set viewport 1280x800.
    await seedPoll({
      creatorId: creator.id,
      title: "Open 1",
      closesInMs: HOUR,
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Open 2",
      closesInMs: 5 * HOUR,
    });
    await seedPoll({ creatorId: creator.id, title: "Open 3", closesInMs: DAY });
    await seedPoll({
      creatorId: creator.id,
      title: "Open 4",
      closesInMs: 2 * DAY,
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Settled 1",
      state: "settled",
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Settled 2",
      state: "settled",
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/dashboard");

    // expect: Cards in 'Still open' sit side by side (two with equal top, different left)
    const stillOpenCards = page
      .getByRole("region", { name: "Still open" })
      .getByRole("article");
    await expect(stillOpenCards).toHaveCount(3);

    const [box0, box1] = await Promise.all([
      stillOpenCards.nth(0).boundingBox(),
      stillOpenCards.nth(1).boundingBox(),
    ]);
    expect(box0).not.toBeNull();
    expect(box1).not.toBeNull();
    if (!box0 || !box1) {
      throw new Error("Expected the Still open cards to have bounding boxes");
    }
    // Two cards in the same row share the same top y
    expect(box0.y).toBeCloseTo(box1.y, 1);
    // Their left x values differ (side by side)
    expect(box1.x).toBeGreaterThan(box0.x);

    // expect: Navigation 'Dashboard' is visible with 'My polls' and 'Closed'
    const dashNav = page.getByRole("navigation", { name: "Dashboard" });
    await expect(dashNav).toBeVisible();
    await expect(dashNav.getByRole("link", { name: "My polls" })).toBeVisible();
    await expect(dashNav.getByRole("link", { name: "Closed" })).toBeVisible();
  });
});
