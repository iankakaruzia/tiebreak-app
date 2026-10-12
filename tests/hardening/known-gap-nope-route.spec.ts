// spec: specs/08-hardening.md § 14.5
// seed: tests/seed.spec.ts
// bug: B24

import { expect, test } from "../fixtures";
import { knownBug, knownBugTest } from "./helpers";

test.describe("Known gaps", () => {
  knownBugTest(
    "[KNOWN GAP] Unknown non-poll route shows framework 404 under scaffold header",
    knownBug(
      "B24: /nope shows the Next.js default 404 under a leftover Home / Dashboard header, which also tops /polls/<id>",
    ),
    async ({ page, creator, seedPoll }) => {
      const poll = await seedPoll({
        creatorId: creator.id,
        creatorName: creator.name,
      });
      const scaffoldLinks = [
        page.getByRole("link", { name: "Home", exact: true }),
        page.getByRole("link", { name: "Dashboard", exact: true }),
      ];

      const response = await page.goto("/nope");
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        /isn’t here|not found/i,
      );
      await expect(
        page.getByRole("link", { name: "Back to Tiebreak" }),
      ).toBeVisible();
      await expect(page.getByText("This page could not be found.")).toHaveCount(
        0,
      );
      for (const link of scaffoldLinks) await expect(link).toHaveCount(0);

      await page.goto(poll.creatorPath);
      await expect(
        page.getByRole("heading", { level: 1, name: poll.title }),
      ).toBeVisible();
      for (const link of scaffoldLinks) await expect(link).toHaveCount(0);
    },
  );
});
