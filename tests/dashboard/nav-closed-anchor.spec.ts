// spec: specs/02-dashboard.md § 4.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

test.describe("Navigation", () => {
  test("Closed link jumps to the settled section", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 6 open polls and 3 settled polls (enough to need scrolling at 800px height).
    await seedPoll({
      creatorId: creator.id,
      title: "Open 1",
      closesInMs: HOUR,
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Open 2",
      closesInMs: 2 * HOUR,
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Open 3",
      closesInMs: 5 * HOUR,
    });
    await seedPoll({ creatorId: creator.id, title: "Open 4", closesInMs: DAY });
    await seedPoll({
      creatorId: creator.id,
      title: "Open 5",
      closesInMs: 2 * DAY,
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Open 6",
      closesInMs: 3 * DAY,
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
    await seedPoll({
      creatorId: creator.id,
      title: "Settled 3",
      state: "settled",
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/dashboard");

    // expect: 'Settled' heading is initially below the fold
    const settledHeading = page.getByRole("heading", {
      name: "Settled",
      exact: true,
    });
    await expect(settledHeading).toBeAttached();
    // toBeInViewport with ratio:0 passes as long as a single pixel is visible;
    // use not.toBeInViewport to assert it is fully outside the viewport.
    await expect(settledHeading).not.toBeInViewport();

    // Click 'Closed' in the Dashboard navigation.
    await page
      .getByRole("navigation", { name: "Dashboard" })
      .getByRole("link", { name: "Closed" })
      .click();

    // expect: URL hash is #settled and the 'Settled' heading is scrolled into the viewport
    await expect(page).toHaveURL(/#settled$/);
    await expect(settledHeading).toBeInViewport();
  });
});
