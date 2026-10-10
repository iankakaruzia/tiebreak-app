// spec: specs/02-dashboard.md § 3.5
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

test.describe("Poll cards", () => {
  test("Pending suggestion badge singular, plural and absent", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: 3 open polls closing in 1h, 5h, 2 days with 1, 2 and 0 pending suggestions.
    await seedPoll({
      creatorId: creator.id,
      title: "Featured",
      closesInMs: HOUR,
      options: [
        "Regular",
        {
          label: "Suggestion One",
          suggestedBy: "Ada",
          suggestionStatus: "pending",
        },
      ],
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Second",
      closesInMs: 5 * HOUR,
      options: [
        "Regular",
        {
          label: "Suggestion Two",
          suggestedBy: "Kai",
          suggestionStatus: "pending",
        },
        {
          label: "Suggestion Three",
          suggestedBy: "Noor",
          suggestionStatus: "pending",
        },
      ],
    });
    await seedPoll({
      creatorId: creator.id,
      title: "Third",
      closesInMs: 2 * DAY,
      options: ["Option A", "Option B"],
    });

    await page.goto("/dashboard");

    // expect: Featured card shows '1 suggestion waiting'
    const needsYou = page.getByRole("region", { name: "Needs you" });
    await expect(needsYou.getByText("1 suggestion waiting")).toBeVisible();

    // expect: Second card shows '2 suggestions waiting'
    const stillOpen = page.getByRole("region", { name: "Still open" });
    const secondCard = stillOpen
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "Second" }) });
    await expect(secondCard.getByText("2 suggestions waiting")).toBeVisible();

    // expect: Third card shows no 'waiting' badge
    const thirdCard = stillOpen
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "Third" }) });
    await expect(thirdCard.getByText(/waiting/)).toHaveCount(0);
  });
});
