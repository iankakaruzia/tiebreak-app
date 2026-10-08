import { expect, test } from "../fixtures";

test.describe("Route protection", () => {
  test("Signed-out voter can open a vote link without a login wall", async ({
    page,
    seedPoll,
  }) => {
    const open = await seedPoll({
      state: "open",
      title: "Where are we eating on Friday?",
    });
    await page.goto(open.votePath);
    await expect(page).toHaveURL(new RegExp(`${open.votePath}$`));
    await expect(page).not.toHaveURL(/\/(login|signup)/);
    await expect(page).toHaveTitle(/^Cast your vote.*Tiebreak$/);
    await expect(
      page.getByRole("heading", { level: 1, name: open.title }),
    ).toBeVisible();
    await expect(
      page.getByRole("textbox", { name: "Your name" }),
    ).toBeVisible();
    await expect(page.getByRole("radio", { name: "Tacos" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Log in" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Sign up" })).toHaveCount(0);

    const settled = await seedPoll({ state: "settled" });
    await page.goto(settled.votePath);
    await expect(page).toHaveURL(new RegExp(`${settled.votePath}$`));
    await expect(page).not.toHaveURL(/\/(login|signup)/);

    await page.goto("/p/abc");
    await expect(page).toHaveURL(/\/p\/abc$/);
    await expect(page).not.toHaveURL(/\/(login|signup)/);
    await expect(page).toHaveTitle("Cast your vote · abc · Tiebreak");
  });
});
