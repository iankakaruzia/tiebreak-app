import { expect, test } from "../fixtures";

test.describe("Auth screens", () => {
  test("Login screen content", async ({ page }) => {
    await page.goto("/login");
    const main = page.getByRole("main");

    await expect(
      page.getByRole("heading", { level: 1, name: "Log in" }),
    ).toBeVisible();
    await expect(
      main.getByText(
        "Pick up where you left off — your open polls are still counting.",
      ),
    ).toBeVisible();
    await expect(
      main.getByText(
        "Use the same Google account you signed up with. There’s no password to forget.",
      ),
    ).toBeVisible();

    await expect(main.getByText("New here?")).toBeVisible();
    await expect(main.getByRole("link", { name: "Sign up" })).toHaveAttribute(
      "href",
      "/signup",
    );
    await expect(
      page
        .getByRole("navigation", { name: "Auth navigation" })
        .getByRole("link", { name: "Sign up" }),
    ).toHaveAttribute("href", "/signup");

    await expect(
      main.getByText(
        "Only here to vote? You don’t need to log in — open the link the group chat sent you.",
      ),
    ).toBeVisible();
  });
});
