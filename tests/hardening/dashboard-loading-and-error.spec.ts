// spec: specs/08-hardening.md § 13.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { holdRequests, trpcError500 } from "./helpers";

const DASHBOARD_QUERY = "**/api/trpc/dashboard**";

test.describe("Slow and failing dashboard API", () => {
  test("Dashboard shows a named loading state and survives a 500", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
    });
    const uncaught: string[] = [];
    page.on("pageerror", (error) => uncaught.push(error.message));

    const respond = await holdRequests(page, DASHBOARD_QUERY);
    await page.goto("/dashboard");
    const loading = page.getByRole("main", { name: "Loading your polls" });
    await expect(loading).toBeVisible();
    respond();
    await expect(page.getByRole("heading", { name: poll.title })).toBeVisible();
    await expect(loading).toHaveCount(0);

    await page.unroute(DASHBOARD_QUERY);
    await page.route(DASHBOARD_QUERY, (route) => route.fulfill(trpcError500()));
    await page.reload();

    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Your polls could not load. Try again." }),
    ).toBeVisible();
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("main")).not.toBeEmpty();
    expect(uncaught).toEqual([]);
  });
});
