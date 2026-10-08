import { expect, test } from "../fixtures";

test.describe("Route protection", () => {
  test.fixme("[KNOWN GAP] Creator poll page uses designed chrome, not the scaffold header", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const seeded = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
    });
    await page.goto(seeded.creatorPath);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Tiebreak home" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "New poll" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: creator.name }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Home", exact: true }),
    ).toHaveCount(0);
  });
});
