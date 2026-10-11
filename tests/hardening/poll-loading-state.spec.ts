// spec: specs/08-hardening.md § 4.5
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { castButton, holdRequests } from "./helpers";

test.describe("Missing poll 404", () => {
  test("Slow poll API shows a named loading state", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll();
    const respond = await holdRequests(page, "**/api/trpc/polls.getVotePage**");

    await page.goto(poll.votePath);

    const loading = page.getByRole("main", { name: /loading/i });
    await expect(loading).toBeVisible();
    await expect(page.getByRole("heading", { name: poll.title })).toHaveCount(
      0,
    );

    respond();

    await expect(
      page.getByRole("heading", { level: 1, name: poll.title }),
    ).toBeVisible();
    await expect(loading).toHaveCount(0);
    await expect(castButton(page)).toBeVisible();
  });
});
