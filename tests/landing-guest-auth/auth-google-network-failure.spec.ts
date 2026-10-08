import { expect, test } from "../fixtures";

test.describe("Auth screens", () => {
  test("Aborted social sign-in request reports an error and re-enables the button", async ({
    page,
  }) => {
    let requestCount = 0;
    await page.route("**/api/auth/sign-in/social", async (route) => {
      requestCount += 1;
      await route.abort();
    });
    await page.goto("/login");

    const button = page.getByRole("button", { name: "Continue with Google" });
    const status = page.getByRole("main").getByRole("status");

    await button.click();
    await expect.poll(() => requestCount).toBe(1);
    await expect(status).toHaveText("Google sign-in could not start.");
    await expect(button).toBeEnabled();
    await expect(button).toHaveText("Continue with Google");

    await button.click();
    await expect.poll(() => requestCount).toBe(2);
    await expect(status).toHaveText("Google sign-in could not start.");
    await expect(button).toBeEnabled();
    await expect(button).toHaveText("Continue with Google");
  });
});
