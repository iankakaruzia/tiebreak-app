// spec: specs/08-hardening.md § 9.2
// seed: tests/seed.voter.spec.ts
// bug: B26

import { expect, test } from "../fixtures";
import { castButton, knownBug, knownBugTest } from "./helpers";

test.describe("Semantics and announcements", () => {
  knownBugTest(
    "Document titles are unique and descriptive on public routes",
    knownBug(
      "B26: the vote page title shows the raw poll id instead of the poll title",
    ),
    async ({ page, seedPoll }) => {
      test.slow();
      const poll = await seedPoll({ title: "Where are we eating on Friday?" });
      const titles: Record<string, string> = {};

      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      titles.landing = await page.title();

      await page.goto("/dashboard?guest=1");
      await expect(
        page.getByRole("heading", { level: 1, name: "Morgan's polls" }),
      ).toBeVisible();
      titles.guestDashboard = await page.title();

      await page.goto("/polls/new");
      await expect(page).toHaveURL(/\/login/);
      await expect(
        page.getByRole("heading", { level: 1, name: "Log in" }),
      ).toBeVisible();
      titles.login = await page.title();

      await page.goto(poll.votePath);
      await expect(castButton(page)).toBeVisible();
      titles.vote = await page.title();

      expect(new Set(Object.values(titles)).size, JSON.stringify(titles)).toBe(
        Object.keys(titles).length,
      );
      expect(titles.landing).toMatch(/tiebreak/i);
      expect(titles.guestDashboard).toMatch(/polls|dashboard|guest/i);
      expect(titles.login).toMatch(/log in/i);
      expect(titles.vote).toContain(poll.title);
      expect(titles.vote).not.toContain(poll.id);
    },
  );
});
