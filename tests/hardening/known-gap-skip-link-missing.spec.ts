// spec: specs/08-hardening.md § 14.6
// seed: tests/seed.spec.ts
// bug: B25

import { expect, test } from "../fixtures";
import {
  castVote,
  focusIsInside,
  knownBug,
  knownBugTest,
  MISSING_POLL_HEADING,
  QUERY_RETRIES_DELAY_ERROR_STATE_MS,
  UNKNOWN_POLL_PATH,
} from "./helpers";

test.describe("Known gaps", () => {
  knownBugTest(
    "[KNOWN GAP] Skip link missing on several pages",
    knownBug(
      "B25: no skip link on /login, /signup, the guest dashboard, the race, the reveal, /polls/<id> and the poll 404",
    ),
    async ({ page, creator, seedPoll }) => {
      test.slow();
      const owned = await seedPoll({
        creatorId: creator.id,
        creatorName: creator.name,
      });
      const open = await seedPoll({
        options: [{ label: "Tacos", votes: 2 }, "Ramen"],
      });
      const settled = await seedPoll({
        state: "settled",
        options: [{ label: "Tacos", votes: ["Priya"] }, "Ramen"],
      });

      const expectWorkingSkipLink = async (where: string) => {
        const skipLink = page.locator('a[href^="#main"]');
        await expect.soft(skipLink, `skip link on ${where}`).toHaveCount(1);
        if ((await skipLink.count()) !== 1) return;
        await expect.soft(skipLink).toHaveText(/skip to (main )?content/i);
        await skipLink.focus();
        await page.keyboard.press("Enter");
        await page.keyboard.press("Tab");
        expect
          .soft(await focusIsInside(page.getByRole("main")), `skip on ${where}`)
          .toBe(true);
      };

      for (const route of ["/login", "/signup", "/dashboard?guest=1"]) {
        await page.goto(route);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expectWorkingSkipLink(route);
      }

      await page.goto(open.votePath);
      await castVote(page, { name: "Sam", option: "Ramen" });
      await expectWorkingSkipLink("post-vote race");

      await page.goto(settled.votePath);
      await expect(
        page.getByRole("region", { name: "Winning option" }),
      ).toBeVisible();
      await expectWorkingSkipLink("settled reveal");

      await page.goto(owned.creatorPath);
      await expect(
        page.getByRole("heading", { level: 1, name: owned.title }),
      ).toBeVisible();
      await expectWorkingSkipLink("creator poll page");

      await page.goto(UNKNOWN_POLL_PATH);
      await expect(
        page.getByRole("heading", { name: MISSING_POLL_HEADING }),
      ).toBeVisible({
        timeout: QUERY_RETRIES_DELAY_ERROR_STATE_MS,
      });
      await expectWorkingSkipLink("poll 404");
    },
  );
});
