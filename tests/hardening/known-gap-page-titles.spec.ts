// spec: specs/08-hardening.md § 14.7
// seed: tests/seed.spec.ts
// bug: B26

import { expect, test } from "../fixtures";
import { castButton, knownBug, knownBugTest } from "./helpers";

const GENERIC_TITLE = "Tiebreak — settle it with the crew";

test.describe("Known gaps", () => {
  knownBugTest(
    "[KNOWN GAP] Page titles are generic or show raw ids",
    knownBug(
      "B26: /login and /signup use the generic title, the creator page is 'Your poll · Tiebreak' and the vote page shows the raw poll id",
    ),
    async ({ page, creator, seedPoll }) => {
      test.slow();
      const owned = await seedPoll({
        creatorId: creator.id,
        creatorName: creator.name,
        title: "Pizza night: what are we ordering?",
      });
      const settled = await seedPoll({
        state: "settled",
        title: "Friday film club pick",
        options: [{ label: "Tacos", votes: ["Priya"] }, "Ramen"],
      });
      const titles: Record<string, string> = {};

      await page.goto("/login");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      titles.login = await page.title();
      await page.goto("/signup");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      titles.signup = await page.title();

      await page.goto("/polls/new");
      await page.getByLabel("What are you deciding?").fill("Karaoke shortlist");
      await page.getByRole("textbox", { name: "Option 1" }).fill("A");
      await page.getByRole("textbox", { name: "Option 2" }).fill("B");
      await page.getByRole("button", { name: "Create poll" }).click();
      await expect(page.getByText("Poll created")).toBeVisible();
      titles.share = await page.title();

      await page.goto(owned.creatorPath);
      await expect(
        page.getByRole("heading", { level: 1, name: owned.title }),
      ).toBeVisible();
      titles.creator = await page.title();

      await page.goto(settled.votePath);
      await expect(
        page.getByRole("region", { name: "Winning option" }),
      ).toBeVisible();
      titles.reveal = await page.title();

      await page.goto(owned.votePath);
      await expect(castButton(page)).toBeVisible();
      titles.vote = await page.title();

      expect
        .soft(new Set(Object.values(titles)).size, JSON.stringify(titles))
        .toBe(Object.keys(titles).length);
      for (const [name, title] of Object.entries(titles)) {
        expect.soft(title, `${name} title`).not.toBe(GENERIC_TITLE);
        expect
          .soft(title, `${name} title`)
          .not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/);
      }
      expect.soft(titles.login).toMatch(/log in/i);
      expect.soft(titles.signup).toMatch(/sign up/i);
      expect.soft(titles.share).toContain("Karaoke shortlist");
      expect.soft(titles.creator).toContain(owned.title);
      expect.soft(titles.reveal).toContain(settled.title);
      expect.soft(titles.vote).toContain(owned.title);
    },
  );
});
