// spec: specs/06-live-race.md § 6.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Creator view", () => {
  test("Score line mood follows the lead margin", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll1 = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 3 },
        { label: "Ramen", votes: 1 },
      ],
    });

    await page.goto(poll1.creatorPath);

    await expect(
      page.getByText("4 votes in \u2014 still anyone\u2019s game"),
    ).toBeVisible();

    await expect(
      page
        .getByRole("region", { name: "Leading option" })
        .getByText("ahead by 2"),
    ).toBeVisible();

    const poll2 = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 4 },
        { label: "Ramen", votes: 1 },
      ],
    });

    await page.goto(poll2.creatorPath);

    await expect(
      page.getByText("5 votes in — Tacos is pulling ahead"),
    ).toBeVisible();

    await expect(
      page
        .getByRole("region", { name: "Leading option" })
        .getByText("ahead by 3"),
    ).toBeVisible();

    const poll3 = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 2 },
        { label: "Ramen", votes: 2 },
      ],
    });

    await page.goto(poll3.creatorPath);

    await expect(
      page.getByText("4 votes in \u2014 it\u2019s a dead heat"),
    ).toBeVisible();
  });
});
