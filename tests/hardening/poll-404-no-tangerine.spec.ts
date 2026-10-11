// spec: specs/08-hardening.md § 4.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  coloursOf,
  MISSING_POLL_HEADING,
  QUERY_RETRIES_DELAY_ERROR_STATE_MS,
  tangerineColours,
  tokenColour,
  UNKNOWN_POLL_PATH,
} from "./helpers";

test.describe("Missing poll 404", () => {
  test("404 uses no tangerine colour", async ({ page }) => {
    await page.goto(UNKNOWN_POLL_PATH);
    await expect(
      page.getByRole("heading", { name: MISSING_POLL_HEADING }),
    ).toBeVisible({
      timeout: QUERY_RETRIES_DELAY_ERROR_STATE_MS,
    });

    const main = page.getByRole("main");
    const nav = page.getByRole("navigation");
    const used = [
      ...(await coloursOf(nav.getByRole("link"))),
      ...(await coloursOf(main.getByRole("link"))),
      ...(await coloursOf(main.getByRole("button"))),
      ...(await coloursOf(main.getByText("404", { exact: true }))),
    ];

    expect(used.length).toBeGreaterThan(0);
    for (const tangerine of tangerineColours()) {
      expect(used).not.toContain(tangerine);
    }
    expect(
      await page
        .getByRole("link", { name: "Try as guest" })
        .evaluate((link) => getComputedStyle(link).color),
    ).toBe(tokenColour("cocoa"));
  });
});
