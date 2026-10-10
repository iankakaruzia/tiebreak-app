// spec: specs/02-dashboard.md § 4.8 [KNOWN GAP B24]
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Navigation", () => {
  test.fixme("[KNOWN GAP B24] Creator poll page keeps scaffold header after View live results", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 1 open poll.
    await seedPoll({ creatorId: creator.id, closesInMs: HOUR });

    await page.goto("/dashboard");
    await page
      .getByRole("region", { name: "Needs you" })
      .getByRole("link", { name: "View live results" })
      .click();

    // SPEC: the poll page shows the dashboard header
    // (Tiebreak home, My polls, Closed, New poll, user menu).
    const banner = page.getByRole("banner");
    await expect(
      banner.getByRole("link", { name: "Tiebreak home" }),
    ).toBeVisible();
    await expect(
      banner.getByRole("navigation", { name: "Dashboard" }),
    ).toBeVisible();
    await expect(banner.getByRole("link", { name: "New poll" })).toBeVisible();
    await expect(
      banner.getByRole("button", { name: creator.name }),
    ).toBeVisible();

    // TODAY: the page shows the leftover scaffold header with links 'Home' and 'Dashboard',
    // a user-menu button and an hr, and no 'My polls' navigation.
    // When this fixme is removed the above expectations should pass.
  });
});
