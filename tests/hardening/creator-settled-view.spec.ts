// spec: specs/08-hardening.md § 6.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Creator links and closed states", () => {
  test("Creator opens a settled poll and sees the reveal with creator actions", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });

    await page.goto(poll.creatorPath);

    await expect(
      page.getByRole("heading", { level: 1, name: "It’s settled." }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Winning option" })
        .getByRole("heading", { name: "Tacos" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Reopen voting" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Copy result" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "End voting" })).toHaveCount(
      0,
    );
  });
});
