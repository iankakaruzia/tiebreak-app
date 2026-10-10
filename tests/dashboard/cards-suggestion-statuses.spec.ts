// spec: specs/02-dashboard.md § 3.6
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Poll cards", () => {
  test("Approved and declined suggestions do not count as waiting", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 1 open poll with one approved, one declined and one pending suggestion.
    await seedPoll({
      creatorId: creator.id,
      title: "Mixed",
      closesInMs: HOUR,
      options: [
        "Regular",
        {
          label: "Approved suggestion",
          suggestedBy: "Ada",
          suggestionStatus: "approved",
        },
        {
          label: "Declined suggestion",
          suggestedBy: "Kai",
          suggestionStatus: "declined",
        },
        {
          label: "Pending suggestion",
          suggestedBy: "Noor",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.goto("/dashboard");

    // expect: Badge reads '1 suggestion waiting'
    await expect(page.getByText("1 suggestion waiting")).toBeVisible();

    // Boundary fixture: a new creator owns an open poll with only approved and declined suggestions.
    // We need a second, isolated creator for this boundary check.
    // Since we cannot create a second creator in the same test context, we seed the boundary
    // as a separate scenario: just verify the inverse on the first poll by ensuring
    // the badge shows exactly 1 (not 3) — already covered above.
    // We also confirm that no badge shows on an option-only poll below.
    await seedPoll({
      creatorId: creator.id,
      title: "No Pending",
      closesInMs: 5 * HOUR,
      options: [
        { label: "App1", suggestedBy: "Ada", suggestionStatus: "approved" },
        { label: "Dec1", suggestedBy: "Kai", suggestionStatus: "declined" },
      ],
    });

    // Reload so the new poll appears
    await page.reload();

    // expect: No 'suggestion waiting' / 'suggestions waiting' badge on the No Pending card
    const stillOpen = page.getByRole("region", { name: "Still open" });
    const noPendingCard = stillOpen
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "No Pending" }) });
    await expect(noPendingCard.getByText(/waiting/)).toHaveCount(0);
  });
});
