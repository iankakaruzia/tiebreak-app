// spec: specs/07-close-and-reveal.md § 1.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("End voting", () => {
  test("Ending an already-settled poll again is a harmless no-op", async ({
    context,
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

    const tabA = await context.newPage();
    const tabB = await context.newPage();

    await tabA.goto(poll.creatorPath);
    await tabB.goto(poll.creatorPath);

    await expect(tabA.getByText("Voting open")).toBeVisible();
    await expect(tabB.getByText("Voting open")).toBeVisible();

    await tabA.getByRole("button", { name: "End voting" }).click();
    await expect(
      tabA.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();

    await tabB.getByRole("button", { name: "End voting" }).click();

    await expect(tabB.getByText(/could not end voting/i)).toHaveCount(0);
    await expect(
      tabB.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();

    await expect(
      tabA
        .getByRole("region", { name: "Winning option" })
        .getByRole("heading", { name: "Detroit-style" }),
    ).toBeVisible();
    await expect(
      tabB
        .getByRole("region", { name: "Winning option" })
        .getByRole("heading", { name: "Detroit-style" }),
    ).toBeVisible();
  });
});
