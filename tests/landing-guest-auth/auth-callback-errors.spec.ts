import { expect, test } from "../fixtures";

const screens = [
  { path: "/login", heading: "Log in" },
  { path: "/signup", heading: "Sign up" },
];

const errors = [
  { code: "access_denied", message: "Google sign-in was cancelled." },
  { code: "state_mismatch", message: "Google sign-in expired. Try again." },
  { code: "state_invalid", message: "Google sign-in expired. Try again." },
  { code: "state_not_found", message: "Google sign-in expired. Try again." },
  {
    code: "totally_unknown",
    message: "Google sign-in could not be completed.",
  },
];

test.describe("Auth screens", () => {
  test("Callback errors are announced in a status region", async ({ page }) => {
    test.slow(true, "Eleven page loads against the dev server");

    const status = page.getByRole("main").getByRole("status");

    for (const { path, heading } of screens) {
      for (const { code, message } of errors) {
        await page.goto(`${path}?error=${code}`);
        await expect(
          page.getByRole("heading", { level: 1, name: heading }),
        ).toBeVisible();
        await expect(status).toHaveText(message);
        await expect(status).toHaveAttribute("aria-live", "polite");
      }
    }

    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
    await expect(status).toHaveCount(0);
  });
});
