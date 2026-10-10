// spec: specs/02-dashboard.md § 2.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

test.describe("Triage", () => {
  test("Populated dashboard shows heading and counts line", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 3 open polls closing in 1h, 5h, 2 days and 2 settled polls.
    await seedPoll({ creatorId: creator.id, closesInMs: HOUR });
    await seedPoll({ creatorId: creator.id, closesInMs: 5 * HOUR });
    await seedPoll({ creatorId: creator.id, closesInMs: 2 * DAY });
    await seedPoll({ creatorId: creator.id, state: "settled" });
    await seedPoll({ creatorId: creator.id, state: "settled" });

    await page.goto("/dashboard");

    // expect: Heading level 1 "Casey Tester's polls" is visible
    await expect(
      page.getByRole("heading", { level: 1, name: `${creator.name}'s polls` }),
    ).toBeVisible();

    // expect: Counts line reads '3 open · 2 settled'
    await expect(page.getByText("3 open · 2 settled")).toBeVisible();

    // expect: First-run heading 'Call it for the crew.' is absent
    await expect(
      page.getByRole("heading", { name: "Call it for the crew." }),
    ).toHaveCount(0);
  });
});
