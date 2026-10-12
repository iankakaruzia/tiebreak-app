// spec: specs/08-hardening.md § 1.7
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  expectInsideViewportWidth,
  expectNoHorizontalOverflow,
  MISSING_POLL_HEADING,
  PHONE_320,
  QUERY_RETRIES_DELAY_ERROR_STATE_MS,
  UNKNOWN_POLL_PATH,
} from "./helpers";

test.describe("Responsive 320: guest and voter routes", () => {
  test("Poll 404 and unknown-route 404 do not overflow at 320", async ({
    page,
  }) => {
    await page.setViewportSize(PHONE_320);
    await page.goto(UNKNOWN_POLL_PATH);
    await expect(
      page.getByRole("heading", { name: MISSING_POLL_HEADING }),
    ).toBeVisible({
      timeout: QUERY_RETRIES_DELAY_ERROR_STATE_MS,
    });

    await expectNoHorizontalOverflow(page, "poll 404");
    await expectInsideViewportWidth(
      page.getByRole("link", { name: "Try as guest" }),
      "Try as guest",
    );
    await expectInsideViewportWidth(
      page.getByRole("link", { name: "Back to Tiebreak" }),
      "Back to Tiebreak",
    );
    await expect(
      page.getByText(/Settled polls stay up for 30 days after they close/),
    ).toBeVisible();

    await page.goto("/nope");
    await expect(
      page.getByRole("heading", { level: 1, name: "This page isn’t here." }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page, "unknown-route 404");
  });
});
