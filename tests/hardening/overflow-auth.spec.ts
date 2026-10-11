// spec: specs/08-hardening.md § 1.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  expectInsideViewportWidth,
  expectNoHorizontalOverflow,
  PHONE_320,
} from "./helpers";

test.describe("Responsive 320: guest and voter routes", () => {
  test("Login and signup have no horizontal scroll at 320", async ({
    page,
  }) => {
    await page.setViewportSize(PHONE_320);

    for (const [route, heading] of [
      ["/login", "Log in"],
      ["/signup", "Sign up"],
    ] as const) {
      await page.goto(route);
      const title = page.getByRole("heading", { level: 1, name: heading });
      await expect(title).toBeVisible();

      await expectNoHorizontalOverflow(page, route);
      await expectInsideViewportWidth(title, `${route} heading`);
      await expectInsideViewportWidth(
        page.getByRole("button", { name: "Continue with Google" }),
        `${route} Google button`,
      );
    }
  });
});
