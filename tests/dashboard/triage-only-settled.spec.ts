// spec: specs/02-dashboard.md § 2.5
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Triage", () => {
  test("Only settled polls: no Needs you section", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 2 settled polls and 0 open polls.
    await seedPoll({ creatorId: creator.id, state: "settled" });
    await seedPoll({ creatorId: creator.id, state: "settled" });

    await page.goto("/dashboard");

    // expect: Counts line reads '0 open · 2 settled'
    await expect(page.getByText("0 open · 2 settled")).toBeVisible();

    // expect: No 'Needs you' heading, no 'Closing soonest' text, no 'Still open' heading
    await expect(page.getByRole("heading", { name: "Needs you" })).toHaveCount(
      0,
    );
    await expect(page.getByText("Closing soonest")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Still open" })).toHaveCount(
      0,
    );

    // expect: 'Settled' heading lists both polls
    const settled = page.getByRole("region", { name: "Settled" });
    await expect(settled).toBeVisible();
    await expect(settled.getByRole("article")).toHaveCount(2);

    // expect: Page is not the first-run empty state
    await expect(
      page.getByRole("heading", { name: "Call it for the crew." }),
    ).toHaveCount(0);
  });
});
