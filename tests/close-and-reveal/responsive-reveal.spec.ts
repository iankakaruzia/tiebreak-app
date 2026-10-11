/// <reference lib="dom" />
// spec: specs/07-close-and-reveal.md § 13.3
// seed: tests/seed.voter.spec.ts
// bug: B41

import { expect, test } from "../fixtures";

const VIEWPORTS = [
  { width: 320, height: 700 },
  { width: 375, height: 700 },
];

test.describe("Motion and responsive", () => {
  for (const viewport of VIEWPORTS) {
    test(`Reveal has no horizontal scroll at ${viewport.width}px`, async ({
      page,
      seedPoll,
    }) => {
      test.fixme(
        true,
        "B41: Reveal overflows horizontally at 320px and 375px with 12 backers or 60-character labels",
      );

      const winnerPoll = await seedPoll({
        state: "settled",
        options: [
          {
            label: "Tacos",
            votes: [
              "Priya",
              "Ada",
              "Kai",
              "Noor",
              "Theo",
              "Lena",
              "Jonah",
              "Sam",
              "Voter 9",
              "Voter 10",
              "Voter 11",
              "Voter 12",
            ],
          },
          { label: "Ramen", votes: ["R1"] },
        ],
      });

      const tiePoll = await seedPoll({
        state: "settled",
        options: [
          { label: "Cats", votes: ["Ann"] },
          { label: "Dogs", votes: ["Bob"] },
        ],
      });

      const longLabelPoll = await seedPoll({
        state: "settled",
        title: "A".repeat(60),
        options: [
          { label: "B".repeat(60), votes: ["Priya", "Ada"] },
          { label: "C".repeat(60), votes: ["Kai"] },
        ],
      });

      await page.setViewportSize(viewport);

      for (const poll of [winnerPoll, tiePoll, longLabelPoll]) {
        await page.goto(poll.votePath);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

        const { scrollWidth, innerWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(scrollWidth).toBeLessThanOrEqual(innerWidth);

        await expect(
          page.getByRole("button", { name: "Copy result" }),
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Copy link" }),
        ).toBeVisible();
      }
    });
  }
});
