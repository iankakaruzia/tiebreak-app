// spec: specs/08-hardening.md § 9.5
// seed: tests/seed.voter.spec.ts
// bug: B42

import { expect, test } from "../fixtures";
import {
  cancelSuggestDialog,
  castButton,
  expectNoAxeViolations,
  knownBug,
  knownBugTest,
  MISSING_POLL_HEADING,
  openConfirmDialog,
  openSuggestDialog,
  QUERY_RETRIES_DELAY_ERROR_STATE_MS,
  UNKNOWN_POLL_PATH,
  voteReceipt,
} from "./helpers";

test.describe("Semantics and announcements", () => {
  knownBugTest(
    "Axe scan on voter routes and states (AXE)",
    knownBug(
      "B42: axe color-contrast fails on the post-vote race and the settled reveal",
    ),
    async ({ page, seedPoll }) => {
      test.slow();
      const open = await seedPoll({
        suggestionsEnabled: true,
        options: [
          { label: "Tacos", votes: 2, suggestedBy: "Ada" },
          { label: "Ramen", votes: 1 },
          "Burgers",
        ],
      });
      const settled = await seedPoll({
        state: "settled",
        options: [
          { label: "Tacos", votes: ["Priya", "Ada"] },
          { label: "Ramen", votes: ["Kai"] },
        ],
      });

      for (const route of ["/", "/login", "/signup", "/dashboard?guest=1"]) {
        await test.step(route, async () => {
          await page.goto(route);
          await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
          await expectNoAxeViolations(page, route);
        });
      }

      await test.step("open ballot", async () => {
        await page.goto(open.votePath);
        await expect(castButton(page)).toBeVisible();
        await expectNoAxeViolations(page, "open ballot");
      });

      await test.step("suggest dialog", async () => {
        await openSuggestDialog(page);
        await expectNoAxeViolations(page, "suggest dialog");
        await cancelSuggestDialog(page);
      });

      await test.step("confirm dialog and post-vote race", async () => {
        const dialog = await openConfirmDialog(page, {
          name: "Sam",
          option: "Ramen",
        });
        await expectNoAxeViolations(page, "confirm dialog");
        await dialog.getByRole("button", { name: "Yes, cast it" }).click();
        await expect(voteReceipt(page)).toBeVisible();
        await expectNoAxeViolations(page, "post-vote race");
      });

      await test.step("settled reveal", async () => {
        await page.goto(settled.votePath);
        await expect(
          page.getByRole("region", { name: "Winning option" }),
        ).toBeVisible();
        await expectNoAxeViolations(page, "settled reveal");
      });

      await test.step("poll 404", async () => {
        await page.goto(UNKNOWN_POLL_PATH);
        await expect(
          page.getByRole("heading", { name: MISSING_POLL_HEADING }),
        ).toBeVisible({
          timeout: QUERY_RETRIES_DELAY_ERROR_STATE_MS,
        });
        await expectNoAxeViolations(page, "poll 404");
      });
    },
  );
});
