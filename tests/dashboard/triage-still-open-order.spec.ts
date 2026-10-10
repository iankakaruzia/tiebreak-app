// spec: specs/02-dashboard.md § 2.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

test.describe("Triage", () => {
  test("Still open lists remaining open polls ordered by closing time", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: 4 open polls seeded in shuffled order
    // D: 3 days, A: 1h, C: 2 days, B: 5h
    const pollD = await seedPoll({
      creatorId: creator.id,
      title: "Poll D",
      closesInMs: 3 * DAY,
    });
    const pollA = await seedPoll({
      creatorId: creator.id,
      title: "Poll A",
      closesInMs: HOUR,
    });
    const pollC = await seedPoll({
      creatorId: creator.id,
      title: "Poll C",
      closesInMs: 2 * DAY,
    });
    const pollB = await seedPoll({
      creatorId: creator.id,
      title: "Poll B",
      closesInMs: 5 * HOUR,
    });

    await page.goto("/dashboard");

    // expect: Needs you shows A (closes soonest at 1h)
    const needsYou = page.getByRole("region", { name: "Needs you" });
    await expect(
      needsYou.getByRole("heading", { name: pollA.title }),
    ).toBeVisible();

    // expect: 'Still open' h2 lists exactly B, C, D in that order (5h, 2 days, 3 days)
    const stillOpen = page.getByRole("region", { name: "Still open" });
    const cards = stillOpen.getByRole("article");
    await expect(cards).toHaveCount(3);

    // B should come before C, C before D
    const headings = stillOpen.getByRole("heading", { level: 3 });
    await expect(headings.nth(0)).toContainText(pollB.title);
    await expect(headings.nth(1)).toContainText(pollC.title);
    await expect(headings.nth(2)).toContainText(pollD.title);
  });
});
