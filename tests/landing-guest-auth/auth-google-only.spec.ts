import { expect, test } from "../fixtures";

test.describe("Auth screens", () => {
  test("Auth screens offer only a single Google button and no credential fields", async ({
    page,
  }) => {
    for (const path of ["/login", "/signup"]) {
      await page.goto(path);
      const main = page.getByRole("main");

      const googleButton = main.getByRole("button", {
        name: "Continue with Google",
      });
      await expect(googleButton).toHaveCount(1);
      await expect(googleButton).toBeEnabled();
      await expect(googleButton).toHaveAccessibleName("Continue with Google");
      await expect(googleButton.locator("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );

      await expect(main.locator("input")).toHaveCount(0);
      await expect(main.getByRole("textbox")).toHaveCount(0);
      await expect(main.getByRole("button")).toHaveCount(1);
      await expect(
        main.getByRole("button", {
          name: /apple|github|facebook|microsoft|email/i,
        }),
      ).toHaveCount(0);
      await expect(
        main.getByRole("link", {
          name: /apple|github|facebook|microsoft|email/i,
        }),
      ).toHaveCount(0);
    }
  });
});
