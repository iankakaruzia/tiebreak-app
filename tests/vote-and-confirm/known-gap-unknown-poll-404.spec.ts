// spec: specs/04-vote-and-confirm.md § 9.4
// seed: tests/seed.voter.spec.ts
// bug: B6

import { expect, test } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme(// B6: Unknown poll link sits on an empty loading state before the 404
  "[KNOWN GAP] Unknown poll id shows an empty loading state before the 404", async ({
    page,
  }) => {
    // 1. Open /p/00000000-0000-4000-8000-000000000000 with empty storage and observe for ~10 seconds.
    await page.goto("/p/00000000-0000-4000-8000-000000000000");

    // [KNOWN GAP] Today: for several seconds only the empty loading placeholder shows
    // The 404 should appear promptly (spec expectation)

    // expect: Eventually the designed MissingPoll 404 appears (no ballot, no crash)
    // Wait up to 10 seconds for the 404 view to appear
    const missingPollView = page.getByText(
      /poll not found|missing poll|doesn.?t exist/i,
    );
    await expect(missingPollView).toBeVisible({ timeout: 3000 }); // [KNOWN GAP] currently takes much longer

    // expect: No ballot is shown
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /cast my vote/i }),
    ).toHaveCount(0);
  });
});
