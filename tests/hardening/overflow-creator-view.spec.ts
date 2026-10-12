// spec: specs/08-hardening.md § 2.3
// seed: tests/seed.spec.ts
// bug: B21

import { expect, test } from "../fixtures";
import {
  expectNoHorizontalOverflow,
  knownBug,
  knownBugTest,
  PHONE_320,
} from "./helpers";

test.describe("Responsive 320: creator routes", () => {
  knownBugTest(
    "Creator poll page open and settled has no horizontal scroll at 320",
    knownBug(
      "B21: the scaffold header row makes the creator poll page overflow at 320px",
    ),
    async ({ page, creator, seedPoll }) => {
      test.slow();
      const poll = await seedPoll({
        creatorId: creator.id,
        creatorName: creator.name,
        options: [
          { label: "Tacos", votes: ["Priya", "Ada"] },
          { label: "Ramen", votes: ["Kai"] },
          {
            label: "Just order salads",
            suggestedBy: "Sam",
            suggestionStatus: "pending",
          },
        ],
      });

      await page.setViewportSize(PHONE_320);
      await page.goto(poll.creatorPath);
      await expect(
        page.getByRole("region", { name: "Suggestion from Sam" }),
      ).toBeVisible();
      await expectNoHorizontalOverflow(page, "open creator poll page");

      await page.getByRole("button", { name: "End voting" }).click();
      await expect(
        page.getByRole("heading", { level: 1, name: "It’s settled." }),
      ).toBeVisible();
      await expectNoHorizontalOverflow(page, "settled creator poll page");
    },
  );
});
