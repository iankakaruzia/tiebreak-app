import { expect, test } from "../fixtures";
import { holdSocialSignIn } from "./hold-social-sign-in";

test.describe("Auth screens", () => {
  test("Auth error clears when retrying", async ({ page }) => {
    const signIn = await holdSocialSignIn(page);

    await page.goto("/login?error=access_denied");
    const status = page.getByRole("main").getByRole("status");
    const button = page.getByRole("button", { name: "Continue with Google" });
    await expect(status).toHaveText("Google sign-in was cancelled.");

    await button.click();

    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(page.getByText("Google sign-in was cancelled.")).toHaveCount(
      0,
    );
    await expect(status).toHaveCount(0);
    await expect.poll(() => signIn.requestBodies.length).toBe(1);

    signIn.failWithServerError();
    await expect(status).toHaveText("Google sign-in could not start.");
    await expect(page.getByText("Google sign-in was cancelled.")).toHaveCount(
      0,
    );
  });
});
