// spec: specs/02-dashboard.md § 6.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Isolation and errors", () => {
  test("Other creators' and unowned polls never appear", async ({
    page,
    creator,
    otherCreator,
    seedPoll,
  }) => {
    // Fixture: creator owns 1 open poll 'Mine'.
    await seedPoll({
      creatorId: creator.id,
      title: "Mine",
      closesInMs: HOUR,
    });

    // Also seed poll 'Theirs' for a different signed-in creator.
    await seedPoll({
      creatorId: otherCreator.id,
      title: "Theirs",
      closesInMs: HOUR,
    });

    // Seed 'Orphan open' and 'Orphan settled' with creatorId omitted (null).
    await seedPoll({
      title: "Orphan open",
      closesInMs: HOUR,
    });
    await seedPoll({
      title: "Orphan settled",
      state: "settled",
    });

    await page.goto("/dashboard");

    // expect: Counts line reads '1 open · 0 settled'
    await expect(page.getByText("1 open · 0 settled")).toBeVisible();

    // expect: 'Mine' is featured
    const needsYou = page.getByRole("region", { name: "Needs you" });
    await expect(needsYou.getByRole("heading", { name: "Mine" })).toBeVisible();

    // expect: 'Theirs', 'Orphan open' and 'Orphan settled' appear nowhere on the page
    await expect(page.getByRole("heading", { name: "Theirs" })).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Orphan open" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Orphan settled" }),
    ).toHaveCount(0);
  });
});
