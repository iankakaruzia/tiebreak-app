import { expect, test } from "../fixtures";

test.describe("Creator session", () => {
  test("Sign Out ends the session and re-protects creator pages", async ({
    page,
    creator,
  }) => {
    await page.goto("/dashboard");
    await page.getByRole("button", { name: creator.name }).click();
    await page.getByRole("menuitem", { name: "Sign Out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Log in" }),
    ).toBeVisible();

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Log in" }),
    ).toBeVisible();

    await page.goto("/polls/new");
    await expect(page).toHaveURL(/\/login$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Log in" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: `${creator.name}'s polls` }),
    ).toHaveCount(0);

    const response = await page.request.get("/api/trpc/dashboard");
    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body.error.data.code).toBe("UNAUTHORIZED");
  });
});
