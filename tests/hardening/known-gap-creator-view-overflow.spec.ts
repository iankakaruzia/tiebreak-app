// spec: specs/08-hardening.md § 14.3
// seed: tests/seed.spec.ts
// bug: B21

import { expect, test } from "../fixtures";
import {
  expectNoHorizontalOverflow,
  knownBug,
  knownBugTest,
  PHONE_320,
} from "./helpers";

test.describe("Known gaps", () => {
  knownBugTest(
    "[KNOWN GAP] Creator poll page overflows horizontally at 320px",
    knownBug(
      "B21: the leftover scaffold header row (Home, Dashboard, account name) makes scrollWidth 344px at 320px",
    ),
    async ({ page, creator, seedPoll }) => {
      const poll = await seedPoll({
        creatorId: creator.id,
        creatorName: creator.name,
        options: [{ label: "Tacos", votes: 2 }, "Ramen"],
      });
      await page.setViewportSize(PHONE_320);
      await page.goto(poll.creatorPath);
      await expect(
        page.getByRole("heading", { level: 1, name: poll.title }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: creator.name }),
      ).toBeVisible();

      await expectNoHorizontalOverflow(page, "creator poll page");
    },
  );
});
