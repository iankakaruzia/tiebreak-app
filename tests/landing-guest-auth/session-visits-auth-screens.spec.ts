import { expect, test } from "../fixtures";

test.describe("Creator session", () => {
  test("Signed-in creator visiting /login or /signup is not redirected (observed behaviour)", async ({
    page,
    creator,
    seedPoll,
  }) => {
    await seedPoll({ creatorId: creator.id, creatorName: creator.name });
    await page.goto("/login");
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Log in" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Continue with Google" }),
    ).toBeVisible();

    await page.goto("/signup");
    await expect(page).toHaveURL(/\/signup$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Sign up" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Continue with Google" }),
    ).toBeVisible();

    await page.goto("/login?error=access_denied");
    await expect(page).toHaveURL(/\/login\?error=access_denied$/);
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
      "Google sign-in was cancelled.",
    );

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { level: 1, name: `${creator.name}'s polls` }),
    ).toBeVisible();
  });
});
