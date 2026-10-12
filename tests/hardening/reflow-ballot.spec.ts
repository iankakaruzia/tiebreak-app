// spec: specs/08-hardening.md § 3.1
// seed: tests/seed.voter.spec.ts
// bug: B43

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
  UNBROKEN_60_CHARACTER_LABEL,
} from "./helpers";

test.describe("Reflow and touch targets", () => {
  knownBugTest(
    "Long title, unbroken word and 10 long options reflow on the ballot",
    knownBug(
      "B43: a 60-character unbroken option label widens the ballot by about 275px at 320px",
    ),
    async ({ page, seedPoll }) => {
      const poll = await seedPoll({
        title: FIFTEEN_WORD_TITLE,
        options: longOptions(),
      });

      await page.setViewportSize(PHONE_320);
      await page.goto(poll.votePath);
      const title = page.getByRole("heading", { level: 1, name: poll.title });
      await expect(title).toBeVisible();

      await expectNoHorizontalOverflow(page, "long ballot");

      const titleBox = await title.boundingBox();
      const lineHeight = await title.evaluate((heading) =>
        Number.parseFloat(getComputedStyle(heading).lineHeight),
      );
      expect(
        titleBox?.height,
        "title wraps onto several lines",
      ).toBeGreaterThan(lineHeight * 1.5);
      await expectInsideViewportWidth(title, "title");

      const options = page.getByRole("group", { name: "Pick one" });
      await expectInsideViewportWidth(
        options.getByText(UNBROKEN_60_CHARACTER_LABEL, { exact: true }),
        "60-character word",
      );
      for (const label of LONG_BALLOT_LABELS) {
        const text = options.getByText(label, { exact: true });
        await expectInsideViewportWidth(text, label);
        expect.soft(await clippedText(text), `${label} is clipped`).toEqual([]);
      }
    },
  );
});
