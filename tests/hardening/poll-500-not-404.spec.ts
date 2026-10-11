// spec: specs/08-hardening.md § 4.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  castButton,
  MISSING_POLL_HEADING,
  toasts,
  trpcError500,
} from "./helpers";

const POLL_QUERY = "**/api/trpc/polls.getVotePage**";

test.describe("Missing poll 404", () => {
  test("500 from the poll query shows neither the 404 nor a blank page", async ({
    page,
    seedPoll,
  }) => {
    test.slow();
    const poll = await seedPoll();
    const designed404 = page.getByRole("heading", {
      name: MISSING_POLL_HEADING,
    });

    await page.route(POLL_QUERY, (route) => route.fulfill(trpcError500()));
    await page.goto(poll.votePath);
    await expect(designed404).toHaveCount(0);

    await expect(
      toasts(page).or(page.getByRole("alert")).first(),
    ).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("main")).not.toBeEmpty();
    await expect(designed404).toHaveCount(0);

    await page.unroute(POLL_QUERY);
    await page.reload();
    await expect(
      page.getByRole("heading", { level: 1, name: poll.title }),
    ).toBeVisible();
    await expect(castButton(page)).toBeVisible();
  });
});
