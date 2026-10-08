import { expect, test } from "../fixtures";

test.describe("Creator session", () => {
  test("Session persists across reload and new tab", async ({
    page,
    context,
    browser,
    baseURL,
    creator,
    seedPoll,
  }) => {
    test.slow(true, "Five page loads across two tabs and a second context");

    await seedPoll({ creatorId: creator.id, creatorName: creator.name });
    await page.goto("/dashboard");
    await page.reload();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { level: 1, name: `${creator.name}'s polls` }),
    ).toBeVisible();

    const secondTab = await context.newPage();
    await secondTab.goto("/dashboard");
    await expect(secondTab).toHaveURL(/\/dashboard$/);
    await expect(
      secondTab.getByRole("button", { name: creator.name }),
    ).toBeVisible();
    await secondTab.goto("/polls/new");
    await expect(secondTab).toHaveURL(/\/polls\/new$/);
    await expect(
      secondTab.getByRole("heading", { level: 1, name: "New poll" }),
    ).toBeVisible();

    const strangerContext = await browser.newContext({ baseURL });
    try {
      const strangerPage = await strangerContext.newPage();
      await strangerPage.goto("/dashboard");
      await expect(strangerPage).toHaveURL(/\/login$/);
    } finally {
      await strangerContext.close();
    }
  });
});
