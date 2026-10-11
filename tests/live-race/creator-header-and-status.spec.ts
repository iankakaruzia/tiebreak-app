// spec: specs/06-live-race.md § 6.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Creator view", () => {
  test("Creator header, live status, crew strip and End voting are present", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      title: "Pizza night: what are we ordering?",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.goto(poll.creatorPath);

    await expect(page.getByText("Voting open")).toBeVisible();
    await expect(page.getByText(/^Closes /)).toBeVisible();

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Pizza night: what are we ordering?",
      }),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { level: 2, name: /the race/i }),
    ).toBeAttached();

    await expect(
      page.getByText(/6 of your crew voted · last one \d+ minutes? ago/),
    ).toBeVisible();

    await expect(page.getByText("Live — updates as votes land")).toBeVisible();

    await expect(
      page.getByText("6 votes in \u2014 still anyone\u2019s game"),
    ).toBeVisible();

    const shareRegion = page.getByRole("region", { name: "Share" });
    await expect(shareRegion).toBeVisible();
    await expect(
      shareRegion.getByRole("button", { name: "End voting" }),
    ).toBeVisible();
  });
});
