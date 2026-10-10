// spec: specs/02-dashboard.md § 2.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Triage", () => {
  test("Settled polls appear under Settled section", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 1 open poll closing in 1h and 2 settled polls.
    await seedPoll({ creatorId: creator.id, closesInMs: HOUR });
    await seedPoll({
      creatorId: creator.id,
      title: "Done A",
      state: "settled",
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Done B",
      state: "settled",
    });

    await page.goto("/dashboard");

    // expect: Heading 'Settled' is visible with 'Done A' and 'Done B' under it
    const settled = page.getByRole("region", { name: "Settled" });
    await expect(settled).toBeVisible();
    await expect(
      settled.getByRole("heading", { name: "Done A" }),
    ).toBeVisible();
    await expect(
      settled.getByRole("heading", { name: "Done B" }),
    ).toBeVisible();

    // expect: Neither settled poll appears under 'Needs you' or 'Still open'
    const needsYou = page.getByRole("region", { name: "Needs you" });
    await expect(needsYou.getByRole("heading", { name: "Done A" })).toHaveCount(
      0,
    );
    await expect(needsYou.getByRole("heading", { name: "Done B" })).toHaveCount(
      0,
    );

    // expect: 'Still open' heading is absent (only one open poll, it is featured)
    await expect(page.getByRole("heading", { name: "Still open" })).toHaveCount(
      0,
    );
  });
});
