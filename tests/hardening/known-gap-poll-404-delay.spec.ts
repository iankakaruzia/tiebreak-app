// spec: specs/08-hardening.md § 14.8
// seed: tests/seed.spec.ts
// bug: B6

import { expect, test } from "../fixtures";
import {
  knownBug,
  knownBugTest,
  MISSING_POLL_HEADING,
  QUERY_RETRIES_DELAY_ERROR_STATE_MS,
  UNKNOWN_POLL_PATH,
} from "./helpers";

const PROMPT_404_MS = 3000;
const SAMPLE_EVERY_MS = 1000;
const SAMPLE_FOR_MS = 10_000;

test.describe("Known gaps", () => {
  knownBugTest(
    "[KNOWN GAP] Poll 404 appears only after a long unlabelled empty loading state",
    knownBug(
      "B6: the poll query retries NOT_FOUND for several seconds, and the title stays 'Cast your vote · does-not-exist · Tiebreak'",
    ),
    async ({ page }) => {
      await page.clock.install();
      await page.goto(UNKNOWN_POLL_PATH);
      const designed404 = page.getByRole("heading", {
        name: MISSING_POLL_HEADING,
      });

      const samples: Array<{ at: number; state: string }> = [];
      for (let at = 0; at <= SAMPLE_FOR_MS; at += SAMPLE_EVERY_MS) {
        const state = (await designed404.isVisible())
          ? "404"
          : (await page.getByRole("main", { name: /loading/i }).isVisible())
            ? "named loading"
            : "unlabelled";
        samples.push({ at, state });
        await page.clock.runFor(SAMPLE_EVERY_MS);
      }

      expect(
        samples.filter(({ state }) => state === "unlabelled"),
        "every sample is a named loading state or the 404",
      ).toEqual([]);
      const firstShown = samples.find(({ state }) => state === "404");
      expect(firstShown?.at, "404 shows promptly").toBeLessThanOrEqual(
        PROMPT_404_MS,
      );
      await expect(designed404).toBeVisible({
        timeout: QUERY_RETRIES_DELAY_ERROR_STATE_MS,
      });
      await expect(page).toHaveTitle(/isn’t here|not found/i);
      await expect(page).not.toHaveTitle(/does-not-exist/);
    },
  );
});
