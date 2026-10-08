import { expect, test } from "../fixtures";

test.describe("Creator session", () => {
  test("Signed-in creator sees their own dashboard", async ({
    page,
    creator,
    seedPoll,
    isMobile,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      title: "Pizza night: what are we ordering?",
    });
    await page.goto("/dashboard");
    await expect(page).toHaveTitle("Dashboard · Tiebreak");
    await expect(
      page.getByRole("heading", { level: 1, name: `${creator.name}'s polls` }),
    ).toBeVisible();
    await expect(page.getByText("1 open · 0 settled")).toBeVisible();

    const banner = page.getByRole("banner");
    await expect(
      banner.getByRole("link", { name: "Tiebreak home", exact: true }),
    ).toHaveAttribute("href", "/");
    const dashboardNav = banner.getByRole("navigation", {
      name: "Dashboard",
      exact: true,
    });
    if (isMobile) {
      await expect(dashboardNav).toHaveCount(0);
    } else {
      await expect(dashboardNav).toBeVisible();
      await expect(
        dashboardNav.getByRole("link", { name: "My polls" }),
      ).toBeVisible();
      await expect(
        dashboardNav.getByRole("link", { name: "Closed" }),
      ).toBeVisible();
    }
    await expect(
      banner.getByRole("link", { name: "New poll" }),
    ).toHaveAttribute("href", "/polls/new");
    await expect(
      banner.getByRole("button", { name: creator.name }),
    ).toBeVisible();

    await expect(
      page.getByRole("link", { name: "Skip to content" }),
    ).toHaveAttribute("href", "#main-content");

    await expect(page.getByRole("heading", { name: poll.title })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "View live results" }),
    ).toHaveAttribute("href", poll.creatorPath);

    await expect(page.getByText("Morgan's polls")).toHaveCount(0);
    await expect(page.getByText("Guest sample")).toHaveCount(0);
  });
});
