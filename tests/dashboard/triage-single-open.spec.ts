// spec: specs/02-dashboard.md § 2.7
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Triage", () => {
  test("Boundary: exactly one open poll has no Still open section", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns exactly 1 open poll closing in 1h and nothing else.
    const poll = await seedPoll({
      creatorId: creator.id,
      closesInMs: HOUR,
    });

    await page.goto("/dashboard");

    // expect: Counts line reads '1 open · 0 settled'
    await expect(page.getByText("1 open · 0 settled")).toBeVisible();

    // expect: Needs you card shows the poll
    const needsYou = page.getByRole("region", { name: "Needs you" });
    await expect(
      needsYou.getByRole("heading", { name: poll.title }),
    ).toBeVisible();

    // expect: no 'Still open' heading
    await expect(page.getByRole("heading", { name: "Still open" })).toHaveCount(
      0,
    );

    // expect: no duplicate card — only one article total
    await expect(page.getByRole("article")).toHaveCount(1);
  });
});
