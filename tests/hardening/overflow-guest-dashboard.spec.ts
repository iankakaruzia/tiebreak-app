// spec: specs/08-hardening.md § 1.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  expectInsideViewportWidth,
  expectNoHorizontalOverflow,
  PHONE_320,
} from "./helpers";

test.describe("Responsive 320: guest and voter routes", () => {
  test("Guest dashboard has no horizontal scroll at 320", async ({ page }) => {
    await page.setViewportSize(PHONE_320);
    await page.goto("/dashboard?guest=1");
    const heading = page.getByRole("heading", {
      level: 1,
      name: "Morgan's polls",
    });
    await expect(heading).toBeVisible();

    await expectNoHorizontalOverflow(page, "/dashboard?guest=1");
    await expectInsideViewportWidth(heading, "guest heading");
    await expectInsideViewportWidth(
      page.getByText("Guest sample", { exact: true }).first(),
      "guest state label",
    );
    for (const callToAction of await page
      .getByRole("main")
      .getByRole("link")
      .all()) {
      await expectInsideViewportWidth(callToAction, "guest call to action");
    }
  });
});
