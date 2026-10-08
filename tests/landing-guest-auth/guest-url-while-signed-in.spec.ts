import { expect, test } from "../fixtures";

test.describe("Guest dashboard", () => {
  test("Signed-in creator visiting the guest URL sees Morgan's sample, not their own polls", async ({
    page,
    creator,
    seedPoll,
  }) => {
    await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      title: "Casey's private poll",
    });
    await page.goto("/dashboard?guest=1");
    await expect(
      page.getByRole("heading", { level: 1, name: "Morgan's polls" }),
    ).toBeVisible();
    await expect(page.getByText("Guest sample", { exact: true })).toBeVisible();
    await expect(page.getByText("Casey's private poll")).toHaveCount(0);
    await expect(page.getByText(creator.name)).toHaveCount(0);

    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { level: 1, name: `${creator.name}'s polls` }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Casey's private poll" }),
    ).toBeVisible();
  });
});
