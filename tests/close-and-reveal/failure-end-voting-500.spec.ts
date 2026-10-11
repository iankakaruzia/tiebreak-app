// spec: specs/07-close-and-reveal.md § 12.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Failure handling", () => {
  test("End voting request failure keeps the poll open", async ({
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
      ],
    });

    await page.route("**/api/trpc/polls.endVoting**", (route) =>
      route.fulfill({ status: 500, body: "Internal Server Error" }),
    );

    await page.goto(poll.creatorPath);
    await page.getByRole("button", { name: "End voting" }).click();

    await expect(page.getByText(/could not end voting/i)).toBeVisible();

    await expect(page.getByRole("heading", { name: "The race" })).toBeVisible();
    await expect(page.getByText("Voting open")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "End voting" }),
    ).toBeVisible();

    await page.unroute("**/api/trpc/polls.endVoting**");
    await page.getByRole("button", { name: "End voting" }).click();
    await expect(
      page.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();
  });
});
