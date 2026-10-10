// spec: specs/02-dashboard.md § 6.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Isolation and errors", () => {
  test("Loading skeleton has an accessible name", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 1 open poll.
    const poll = await seedPoll({
      creatorId: creator.id,
      title: "My Poll",
      closesInMs: HOUR,
    });

    // Intercept /api/trpc/dashboard* and delay the response by about 3 seconds.
    let resolveDelay!: () => void;
    const delayDone = new Promise<void>((r) => {
      resolveDelay = r;
    });

    await page.route("**/api/trpc/dashboard**", async (route) => {
      await delayDone;
      await route.continue();
    });

    // Go to /dashboard while the response is held.
    const gotoPromise = page.goto("/dashboard");

    // expect: A main landmark named 'Loading your polls' is visible while pending
    const loadingMain = page.getByRole("main", { name: "Loading your polls" });
    await expect(loadingMain).toBeVisible();

    // expect: The poll title is not yet visible
    await expect(page.getByRole("heading", { name: poll.title })).toHaveCount(
      0,
    );

    // Release the delayed response.
    resolveDelay();
    await gotoPromise;

    // expect: The loading main is replaced by the dashboard with the poll shown
    await expect(loadingMain).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Needs you" })).toBeVisible();
  });
});
