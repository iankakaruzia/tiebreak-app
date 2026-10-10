// spec: specs/02-dashboard.md § 4.6 [KNOWN GAP B2]
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Navigation", () => {
  test.fixme("[KNOWN GAP B2] Settled poll cards are not links", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 1 open poll and 1 settled poll 'Done' with votes.
    await seedPoll({ creatorId: creator.id, closesInMs: HOUR });
    await seedPoll({
      creatorId: creator.id,
      title: "Done",
      state: "settled",
      options: [{ label: "Tacos", votes: 2 }],
    });

    await page.goto("/dashboard");

    // SPEC: the settled card title is a link to /polls/<id> so the creator can see the result and use Reopen.
    const settledRegion = page.getByRole("region", { name: "Settled" });
    const doneCard = settledRegion
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "Done" }) });
    await expect(doneCard.getByRole("link", { name: "Done" })).toBeVisible();

    // TODAY: the 'Done' title is plain text inside an h3; no link or button exists inside the settled card.
    // When this fixme is removed the above expectation should pass.
  });
});
