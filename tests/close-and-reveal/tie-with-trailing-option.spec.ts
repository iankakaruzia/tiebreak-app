// spec: specs/07-close-and-reveal.md § 8.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Tie and no-vote reveal", () => {
  test("Tie among top options with a lower option", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      state: "settled",
      options: [
        { label: "Cats", votes: ["Ann", "Cy"] },
        { label: "Dogs", votes: ["Bob", "Di"] },
        { label: "Fish", votes: ["Eve"] },
        "Birds",
      ],
    });

    await page.goto(poll.votePath);

    await expect(
      page.getByRole("heading", { name: "Tied at 2 votes each.", level: 1 }),
    ).toBeVisible();

    const fullResults = page.getByRole("region", { name: "Full results" });
    await expect(fullResults.getByText("Fish")).toBeVisible();
    await expect(fullResults.getByText("1 vote")).toBeVisible();

    await expect(fullResults.getByText("Birds")).toBeVisible();
    await expect(fullResults.getByText("Nobody took this one")).toBeVisible();

    await expect(page.getByText(/5 votes in/)).toBeVisible();
  });
});
