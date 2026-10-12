// spec: specs/08-hardening.md § 4.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  expectNoHorizontalOverflow,
  expectTealFocusRing,
  MISSING_POLL_HEADING,
  PHONE_320,
  QUERY_RETRIES_DELAY_ERROR_STATE_MS,
  UNKNOWN_POLL_PATH,
} from "./helpers";

test.describe("Missing poll 404", () => {
  test("404 works at 320 and is keyboard navigable with an h1", async ({
    page,
  }) => {
    await page.setViewportSize(PHONE_320);
    await page.goto(UNKNOWN_POLL_PATH);
    await expect(
      page.getByRole("heading", { level: 1, name: MISSING_POLL_HEADING }),
    ).toBeVisible({
      timeout: QUERY_RETRIES_DELAY_ERROR_STATE_MS,
    });

    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expectNoHorizontalOverflow(page, "poll 404");

    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "Skip to content" }),
    ).toBeFocused();

    const tryAsGuest = page.getByRole("link", { name: "Try as guest" });
    const stops = [
      page.getByRole("navigation").getByRole("link", { name: "tiebreak" }),
      tryAsGuest,
      page.getByRole("link", { name: "Back to Tiebreak" }),
    ];
    for (const stop of stops) {
      await page.keyboard.press("Tab");
      await expect(stop).toBeFocused();
      await expectTealFocusRing(page, (await stop.textContent()) ?? "link");
    }

    await page.keyboard.press("Shift+Tab");
    await expect(tryAsGuest).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/dashboard?guest=1");
  });
});
