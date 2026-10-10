// spec: specs/02-dashboard.md § 7.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

test.describe("Responsive", () => {
  test.fixme("[KNOWN GAP B20] 320px: no horizontal scroll, nav collapses, cards stack", async ({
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

    // expect: Navigation 'Dashboard' (My polls / Closed) is not visible
    const dashNav = page.getByRole("navigation", { name: "Dashboard" });
    await expect(dashNav).toBeHidden();

    // expect: Header 'New poll', 'Tiebreak home' and the user menu button remain visible
    const banner = page.getByRole("banner");
    await expect(banner.getByRole("link", { name: "New poll" })).toBeVisible();
    await expect(
      banner.getByRole("link", { name: "Tiebreak home" }),
    ).toBeVisible();
    await expect(
      banner.getByRole("button", { name: creator.name }),
    ).toBeVisible();

    // expect: Open and settled cards are a single column: each card's left x is equal
    // and tops increase (stack vertically).
    const stillOpenCards = page
      .getByRole("region", { name: "Still open" })
      .getByRole("article");
    const count = await stillOpenCards.count();
    if (count >= 2) {
      const boxes = await Promise.all(
        Array.from({ length: count }, (_, i) =>
          stillOpenCards.nth(i).boundingBox(),
        ),
      );
      // All cards should have the same left x (single column)
      const lefts = boxes.map((b) => b?.x);
      for (let i = 1; i < lefts.length; i++) {
        expect(lefts[i]).toBeCloseTo(lefts[0] ?? 0, 1);
      }
      // Tops should increase
      const tops = boxes.map((b) => b?.y ?? 0);
      for (let i = 1; i < tops.length; i++) {
        expect(tops[i]).toBeGreaterThan(tops[i - 1] ?? 0);
      }
    }

    // expect: Featured card's 'View live results' is fully inside the viewport
    const viewLiveResults = page
      .getByRole("region", { name: "Needs you" })
      .getByRole("link", { name: "View live results" });
    await expect(viewLiveResults).toBeInViewport();
  });
});
