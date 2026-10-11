// spec: specs/07-close-and-reveal.md § 1.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("End voting", () => {
  test("End voting settles the poll immediately and shows the reveal", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      title: "Pizza night: what are we ordering?",
      options: [
        {
          label: "Detroit-style",
          votes: ["Priya", "Ada", "Kai"],
          suggestedBy: "Priya",
        },
        { label: "Pepperoni", votes: ["Noor", "Theo"] },
        { label: "Margherita", votes: ["Lena"] },
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.clock.install();
    await page.goto(poll.creatorPath);

    await expect(page.getByText("Voting open")).toBeVisible();
    await expect(page.getByRole("heading", { name: "The race" })).toBeVisible();

    await expect(
      page.getByRole("button", { name: "End voting" }),
    ).toBeVisible();

    let creatorPollRequestCount = 0;
    page.on("request", (req) => {
      if (req.url().includes("/api/trpc/polls.getCreatorPoll")) {
        creatorPollRequestCount++;
      }
    });

    await page.getByRole("button", { name: "End voting" }).click();

    await expect(
      page.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Winning option" }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Winning option" })
        .getByRole("heading", { name: "Detroit-style" }),
    ).toBeVisible();

    await expect(page.getByRole("heading", { name: "The race" })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("region", { name: "Suggestion from Sam" }),
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "End voting" })).toHaveCount(
      0,
    );

    await expect(
      page.getByRole("button", { name: "Copy result" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Reopen voting" }),
    ).toBeVisible();

    await expect(
      page.getByText(/6 votes in\. Closed .+ by Casey Tester\./),
    ).toBeVisible();

    const countAfterSettle = creatorPollRequestCount;
    for (let i = 0; i < 6; i++) {
      await page.clock.runFor(1000);
    }
    expect(creatorPollRequestCount).toBe(countAfterSettle);
  });
});
