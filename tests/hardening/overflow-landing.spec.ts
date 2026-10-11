// spec: specs/08-hardening.md § 1.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  expectInsideViewportWidth,
  expectNoHorizontalOverflow,
  PHONE_320,
  PHONE_375,
} from "./helpers";

test.describe("Responsive 320: guest and voter routes", () => {
  test("Landing page has no horizontal scroll at 320 and 375", async ({
    page,
  }) => {
    for (const viewport of [PHONE_320, PHONE_375]) {
      await page.setViewportSize(viewport);
      await page.goto("/");
      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { level: 1 })).toBeVisible();

      await expectNoHorizontalOverflow(page, `/ at ${viewport.width}px`);
      await expectInsideViewportWidth(
        main.getByRole("heading", { level: 1 }),
        "hero heading",
      );
      for (const cta of await main
        .getByRole("link", { name: "Try as guest" })
        .all()) {
        await expectInsideViewportWidth(cta, "Try as guest");
      }
      for (const section of await main.getByRole("region").all()) {
        await expectInsideViewportWidth(section, "landing section");
      }
    }
  });
});
