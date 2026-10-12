// spec: specs/02-dashboard.md § 7.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { expectInsideViewportWidth } from "../hardening/helpers";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

test.describe("Responsive", () => {
  test("[KNOWN GAP B20] 320px: no horizontal scroll, nav collapses, cards stack", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 3 open polls (one with a 15-word title and 2 pending suggestions)
    // and 2 settled polls.
    await seedPoll({
      creatorId: creator.id,
      title:
        "This is a very long poll title with fifteen words to test overflow handling",
      closesInMs: HOUR,
      options: [
        "Regular",
        {
          label: "Suggestion One",
          suggestedBy: "Ada",
          suggestionStatus: "pending",
        },
        {
          label: "Suggestion Two",
          suggestedBy: "Kai",
          suggestionStatus: "pending",
        },
      ],
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Open Two",
      closesInMs: 5 * HOUR,
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Open Three",
      closesInMs: 2 * DAY,
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Settled One",
      state: "settled",
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Settled Two",
      state: "settled",
    });

    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/dashboard");

    // expect: document.documentElement.scrollWidth <= clientWidth (no horizontal scroll)
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      )
      .toBeLessThanOrEqual(0);

    const dashNav = page.getByRole("navigation", { name: "Dashboard" });
    await expect(dashNav).toBeHidden();

    const banner = page.getByRole("banner");
    await expect(banner.getByRole("link", { name: "New poll" })).toBeVisible();
    await expect(
      banner.getByRole("link", { name: "Tiebreak home" }),
    ).toBeVisible();
    await expect(
      banner.getByRole("button", { name: creator.name }),
    ).toBeVisible();

    const stillOpenCards = page
      .getByRole("region", { name: "Still open" })
      .getByRole("article");
    await expect(stillOpenCards).toHaveCount(2);
    const boxes = await Promise.all([
      stillOpenCards.nth(0).boundingBox(),
      stillOpenCards.nth(1).boundingBox(),
    ]);
    if (!boxes[0] || !boxes[1]) {
      throw new Error("Expected Still open cards to have bounding boxes");
    }
    expect(boxes[1].x).toBeCloseTo(boxes[0].x, 1);
    expect(boxes[1].y).toBeGreaterThan(boxes[0].y);

    const viewLiveResults = page
      .getByRole("region", { name: "Needs you" })
      .getByRole("link", { name: "View live results" });
    await expectInsideViewportWidth(viewLiveResults, "View live results");
  });
});
