// spec: specs/02-dashboard.md § 4.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Navigation", () => {
  test("Header navigation: New poll, My polls, user menu", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 1 open poll. Go to /dashboard at 1280px.
    await seedPoll({ creatorId: creator.id, closesInMs: HOUR });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/dashboard");

    const banner = page.getByRole("banner");

    // expect: Banner contains link 'Tiebreak home' (href /)
    await expect(
      banner.getByRole("link", { name: "Tiebreak home" }),
    ).toHaveAttribute("href", "/");

    // expect: navigation 'Dashboard' with 'My polls' (aria-current=page, href /dashboard)
    const nav = banner.getByRole("navigation", { name: "Dashboard" });
    const myPolls = nav.getByRole("link", { name: "My polls" });
    await expect(myPolls).toBeVisible();
    await expect(myPolls).toHaveAttribute("aria-current", "page");
    await expect(myPolls).toHaveAttribute("href", "/dashboard");

    // expect: 'Closed' (href #settled)
    const closedLink = nav.getByRole("link", { name: "Closed" });
    await expect(closedLink).toBeVisible();
    await expect(closedLink).toHaveAttribute("href", "#settled");

    // expect: link 'New poll' (href /polls/new)
    await expect(
      banner.getByRole("link", { name: "New poll" }),
    ).toHaveAttribute("href", "/polls/new");

    // expect: button named 'Casey Tester'
    const userMenuButton = banner.getByRole("button", { name: creator.name });
    await expect(userMenuButton).toBeVisible();

    // Click the 'Casey Tester' button.
    await userMenuButton.click();

    // expect: Menu shows 'My Account', the creator email and 'Sign Out'
    const menu = page.getByRole("menu", { name: creator.name });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("group", { name: "My Account" })).toBeVisible();
    await expect(
      menu.getByRole("menuitem", { name: creator.email, exact: true }),
    ).toBeVisible();
    await expect(
      menu.getByRole("menuitem", { name: "Sign Out" }),
    ).toBeVisible();

    // Press Escape, then click 'New poll'.
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);

    await banner.getByRole("link", { name: "New poll" }).click();

    // expect: URL is /polls/new
    await expect(page).toHaveURL(/\/polls\/new$/);
  });
});
