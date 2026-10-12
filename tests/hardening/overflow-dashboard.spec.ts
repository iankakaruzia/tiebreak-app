// spec: specs/08-hardening.md § 2.1
// seed: tests/seed.spec.ts
// bug: B20

import { expect, test } from "../fixtures";
import {
  DESKTOP,
  expectNoHorizontalOverflow,
  knownBug,
  knownBugTest,
  PHONE_320,
  PHONE_375,
  TABLET,
} from "./helpers";

test.describe("Responsive 320: creator routes", () => {
  knownBugTest(
    "Populated dashboard has no horizontal scroll at 320",
    knownBug(
      "B20: the dashboard header row does not shrink or wrap, so the page overflows at 320px",
    ),
    async ({ page, creator, seedPoll }) => {
      test.slow();
      const poll = await seedPoll({
        creatorId: creator.id,
        creatorName: creator.name,
        title: "Pizza night: what are we ordering?",
        options: [
          { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
          { label: "Pepperoni", votes: 2 },
          { label: "Margherita", votes: 1 },
          {
            label: "Just order salads",
            suggestedBy: "Sam",
            suggestionStatus: "pending",
          },
        ],
      });

      for (const viewport of [PHONE_320, PHONE_375, TABLET, DESKTOP]) {
        await page.setViewportSize(viewport);
        await page.goto("/dashboard");
        const card = page
          .getByRole("region", { name: "Needs you" })
          .getByRole("article");
        await expect(
          card.getByRole("heading", { name: poll.title }),
        ).toBeVisible();

        await expectNoHorizontalOverflow(
          page,
          `/dashboard at ${viewport.width}px`,
        );

        const cardBox = await card.boundingBox();
        if (!cardBox) throw new Error("Featured card has no bounding box");
        for (const name of ["View live results", "Copy link"]) {
          const action = card.getByRole(
            name === "Copy link" ? "button" : "link",
            { name },
          );
          const box = await action.boundingBox();
          if (!box) throw new Error(`${name} has no bounding box`);
          expect
            .soft(box.x, `${name} left edge at ${viewport.width}px`)
            .toBeGreaterThanOrEqual(cardBox.x);
          expect
            .soft(
              box.x + box.width,
              `${name} right edge at ${viewport.width}px`,
            )
            .toBeLessThanOrEqual(cardBox.x + cardBox.width);
        }
      }
    },
  );
});
