import { expect, test } from "../fixtures";
import { holdSocialSignIn } from "./hold-social-sign-in";

test.describe("Auth screens", () => {
  test("Double-click on Continue with Google sends only one request", async ({
    page,
  }) => {
    const signIn = await holdSocialSignIn(page);
    await page.goto("/signup");

    const button = page.getByRole("button", { name: "Continue with Google" });
    await expect(button).toBeEnabled();
    await button.dblclick();

    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute("aria-busy", "true");

    signIn.failWithServerError();
    await expect(button).toBeEnabled();
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
      "Google sign-in could not start.",
    );

    expect(signIn.requestBodies).toEqual([
      {
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: "/signup",
      },
    ]);
  });
});
