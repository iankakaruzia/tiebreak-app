// spec: specs/02-dashboard.md § 6.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Isolation and errors", () => {
  test("Dashboard query failure shows alert", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 1 open poll.
    await seedPoll({ creatorId: creator.id, closesInMs: HOUR });

    // Intercept /api/trpc/dashboard* with a 500 JSON error.
    await page.route("**/api/trpc/dashboard**", (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          error: {
            message: "Internal server error",
            code: -32603,
            data: { code: "INTERNAL_SERVER_ERROR", httpStatus: 500 },
          },
        }),
      }),
    );

    await page.goto("/dashboard");

    // expect: An element with role alert reads 'Your polls could not load. Try again.'
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Your polls could not load. Try again." }),
    ).toBeVisible();

    // expect: No counts line, no poll cards, and not the first-run empty state
    await expect(page.getByText(/\d+ open · \d+ settled/)).toHaveCount(0);
    await expect(page.getByRole("article")).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Call it for the crew." }),
    ).toHaveCount(0);
  });
});
