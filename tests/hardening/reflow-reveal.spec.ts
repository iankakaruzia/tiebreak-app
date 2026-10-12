// spec: specs/08-hardening.md § 3.3
// seed: tests/seed.voter.spec.ts
// bug: B41

import { expect, test } from "../fixtures";
import {
  clippedText,
  expectInsideViewportWidth,
  expectNoHorizontalOverflow,
  FIFTEEN_WORD_TITLE,
  knownBug,
  knownBugTest,
  LONG_BALLOT_LABELS,
  longOptions,
  PHONE_320,
} from "./helpers";

const [winner, second] = LONG_BALLOT_LABELS as [string, string];

test.describe("Reflow and touch targets", () => {
  knownBugTest(
    "Long content reflows on the settled reveal",
    knownBug(
      "B41: a 60-character winner label does not wrap, so the reveal overflows at 320px",
    ),
    async ({ page, seedPoll }) => {
      const poll = await seedPoll({
        state: "settled",
        title: FIFTEEN_WORD_TITLE,
        options: longOptions({
          [winner]: ["Priya", "Ada", "Kai"],
          [second]: ["Noor"],
        }),
      });

      await page.setViewportSize(PHONE_320);
      await page.goto(poll.votePath);
      const card = page.getByRole("region", { name: "Winning option" });
      await expect(card).toBeVisible();

      await expectNoHorizontalOverflow(page, "long reveal");
      await expectInsideViewportWidth(card, "winner card");
      const winnerLabel = card.getByRole("heading", { name: winner });
      await expectInsideViewportWidth(winnerLabel, "winner label");
      expect(await clippedText(winnerLabel)).toEqual([]);
      expect(await clippedText(card)).toEqual([]);
    },
  );
});
