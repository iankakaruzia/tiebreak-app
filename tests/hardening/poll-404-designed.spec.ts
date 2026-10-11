// spec: specs/08-hardening.md § 4.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  castButton,
  MISSING_POLL_HEADING,
  QUERY_RETRIES_DELAY_ERROR_STATE_MS,
  toasts,
  UNKNOWN_POLL_PATH,
} from "./helpers";

test.describe("Missing poll 404", () => {
  test("Unknown poll id shows the designed 404", async ({ page }) => {
    await page.goto(UNKNOWN_POLL_PATH);

    await expect(
      page.getByRole("heading", { level: 1, name: MISSING_POLL_HEADING }),
    ).toBeVisible({
      timeout: QUERY_RETRIES_DELAY_ERROR_STATE_MS,
    });
    await expect(page.getByText("404", { exact: true })).toBeVisible();
    await expect(
      page.getByText(
        "It may have been deleted or the link is wrong. Worth checking the chat for a newer one — links get pasted twice.",
      ),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Settled polls stay up for 30 days after they close, then they’re removed.",
      ),
    ).toBeVisible();

    await expect(
      page.getByRole("link", { name: "Try as guest" }),
    ).toHaveAttribute("href", "/dashboard?guest=1");
    await expect(
      page.getByRole("link", { name: "Back to Tiebreak" }),
    ).toHaveAttribute("href", "/");
    await expect(
      page.getByRole("navigation").getByRole("link", { name: "tiebreak" }),
    ).toHaveAttribute("href", "/");

    await expect(page).toHaveURL(UNKNOWN_POLL_PATH);
    await expect(toasts(page)).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Your name" })).toHaveCount(
      0,
    );
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(castButton(page)).toHaveCount(0);
    await expect(page.getByText(/\d+ votes?/)).toHaveCount(0);
  });
});
