import { expect, test } from "../fixtures";

test.describe("Auth screens", () => {
  test("Signup screen content differs from login", async ({ page }) => {
    await page.goto("/signup");
    const main = page.getByRole("main");

    await expect(
      page.getByRole("heading", { level: 1, name: "Sign up" }),
    ).toBeVisible();
    await expect(
      main.getByText(
        "An account is for making polls. The crew you send the link to never needs one.",
      ),
    ).toBeVisible();
    await expect(
      main.getByText(
        "We use your Google account for sign-in only — your name and email. Tiebreak never posts anywhere or reads your contacts.",
      ),
    ).toBeVisible();

    await expect(main.getByText("Already have an account?")).toBeVisible();
    await expect(main.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
    await expect(
      page
        .getByRole("navigation", { name: "Auth navigation" })
        .getByRole("link", { name: "Log in" }),
    ).toHaveAttribute("href", "/login");

    await expect(
      main.getByText(
        "Only here to vote? You don’t need this page — open the link the group chat sent you.",
      ),
    ).toBeVisible();
  });
});
