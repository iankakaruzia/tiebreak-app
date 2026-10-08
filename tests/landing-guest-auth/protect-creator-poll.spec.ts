import { expect, test } from "../fixtures";

test.describe("Route protection", () => {
  test("Signed-out visit to a creator poll page redirects to login", async ({
    page,
    seedPoll,
  }) => {
    const seeded = await seedPoll({ creatorId: null });
    await page.goto(seeded.creatorPath);
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Log in" }),
    ).toBeVisible();

    await page.goto("/polls/not-a-real-id");
    await expect(page).toHaveURL(/\/login$/);
  });
});
