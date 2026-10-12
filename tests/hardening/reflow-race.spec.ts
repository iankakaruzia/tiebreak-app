// spec: specs/08-hardening.md § 3.2
// seed: tests/seed.voter.spec.ts
// bug: B43

import { expect, test } from "../fixtures";
import {
  castVote,
  expectInsideViewportWidth,
  expectNoHorizontalOverflow,
  FIFTEEN_WORD_TITLE,
  knownBug,
  knownBugTest,
  LONG_BALLOT_LABELS,
  longOptions,
  PHONE_320,
} from "./helpers";

const [leader, second, third, mine] = LONG_BALLOT_LABELS as [
  string,
  string,
  string,
  string,
];

test.describe("Reflow and touch targets", () => {
  knownBugTest(
    "Long content reflows on the post-vote race",
    knownBug(
      "B43: a 60-character unbroken leading label makes the voter race overflow at 320px",
    ),
    async ({ page, seedPoll }) => {
      const poll = await seedPoll({
        title: FIFTEEN_WORD_TITLE,
        options: longOptions({
          [leader]: ["Priya", "Ada", "Kai"],
          [second]: ["Noor", "Theo"],
          [third]: ["Lena"],
        }),
      });

      await page.setViewportSize(PHONE_320);
      await page.goto(poll.votePath);
      await castVote(page, { name: "Sam", option: mine });

      await expectNoHorizontalOverflow(page, "long race");

      const leaderCard = page.getByRole("region", { name: "Leading option" });
      await expectInsideViewportWidth(
        leaderCard.getByRole("heading", { name: leader }),
        "leading label",
      );
      await expect(leaderCard.getByText(/3 of 7 votes/)).toBeVisible();

      const pack = page.getByRole("region", { name: "Other options" });
      const rows = await pack.getByRole("listitem").all();
      expect(rows).toHaveLength(LONG_BALLOT_LABELS.length - 1);
      let previousBottom = 0;
      for (const row of rows) {
        await expectInsideViewportWidth(row, "pack row");
        const box = await row.boundingBox();
        if (!box) throw new Error("Pack row has no bounding box");
        const top = box.y + (await page.evaluate(() => window.scrollY));
        expect
          .soft(top, "rows do not collide")
          .toBeGreaterThanOrEqual(previousBottom - 1);
        previousBottom = top + box.height;
      }
      for (const label of [second, third, mine]) {
        await expectInsideViewportWidth(
          pack.getByText(label, { exact: true }),
          label,
        );
      }
      await expect(pack.getByText("2 votes")).toBeVisible();
    },
  );
});
