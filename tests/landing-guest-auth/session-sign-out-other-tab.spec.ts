import { expect, test } from "../fixtures";

test.describe("Creator session", () => {
  test("Sign Out in one tab invalidates the session in another tab", async ({
    page,
    context,
    creator,
    seedPoll,
  }) => {
    await seedPoll({ creatorId: creator.id, creatorName: creator.name });
    const tabA = page;
    const tabB = await context.newPage();
    await tabA.goto("/dashboard");
    await tabB.goto("/dashboard");
    await expect(
      tabA.getByRole("heading", { level: 1, name: `${creator.name}'s polls` }),
    ).toBeVisible();
    await expect(
      tabB.getByRole("heading", { level: 1, name: `${creator.name}'s polls` }),
    ).toBeVisible();

    await tabA.getByRole("button", { name: creator.name }).click();
    await tabA.getByRole("menuitem", { name: "Sign Out" }).click();
    await expect(tabA).toHaveURL(/\/login$/);
    await tabB.reload();
    await expect(tabB).toHaveURL(/\/login$/);
  });
});
