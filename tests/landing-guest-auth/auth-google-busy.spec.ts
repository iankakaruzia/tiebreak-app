import { expect, test } from "../fixtures";
import { holdSocialSignIn } from "./hold-social-sign-in";

test.describe("Auth screens", () => {
  test("Continue with Google shows busy state and calls the social sign-in endpoint", async ({
    page,
  }) => {
    for (const path of ["/login", "/signup"]) {
      await page.unrouteAll();
      const signIn = await holdSocialSignIn(page);
      await page.goto(path);

      const button = page.getByRole("button", { name: "Continue with Google" });
      const status = page.getByRole("main").getByRole("status");
      await expect(button).toBeEnabled();

      await button.click();
      await expect(button).toHaveText("Connecting to Google…");
      await expect(button).toBeDisabled();
      await expect(button).toHaveAttribute("aria-busy", "true");
      await expect(button).toHaveAccessibleName("Continue with Google");
      await expect
        .poll(() => signIn.requestBodies)
        .toEqual([
          {
            provider: "google",
            callbackURL: "/dashboard",
            errorCallbackURL: path,
          },
        ]);

      signIn.failWithServerError();
      await expect(button).toHaveText("Continue with Google");
      await expect(button).toBeEnabled();
      await expect(button).toHaveAttribute("aria-busy", "false");
      await expect(status).toHaveText("Google sign-in could not start.");
    }
  });
});
