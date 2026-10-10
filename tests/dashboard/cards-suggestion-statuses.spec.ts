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

    await expect(page.getByText("1 suggestion waiting")).toBeVisible();
  });

  test("Boundary fixture has no waiting badge for approved and declined suggestions", async ({
    page,
    creator,
    seedPoll,
  }) => {
    await seedPoll({
      creatorId: creator.id,
      title: "No Pending",
      closesInMs: 5 * HOUR,
      options: [
        { label: "App1", suggestedBy: "Ada", suggestionStatus: "approved" },
        { label: "Dec1", suggestedBy: "Kai", suggestionStatus: "declined" },
      ],
    });

    await page.goto("/dashboard");

    const needsYou = page.getByRole("region", { name: "Needs you" });
    const noPendingCard = needsYou
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "No Pending" }) });
    await expect(noPendingCard.getByText(/waiting/)).toHaveCount(0);
  });
});
