// spec: specs/07-close-and-reveal.md § 7.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { backerChip } from "./helpers";

test.describe("Winner reveal", () => {
  test("Creator view shows no 'You' attribution", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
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

    await page.goto(poll.creatorPath);

    for (const name of ["Priya", "Ada", "Kai", "Noor", "Theo", "Lena"]) {
      await expect(backerChip(page, name)).toBeVisible();
    }

    await expect(page.getByText("You", { exact: true })).toHaveCount(0);
    await expect(page.getByText("You didn\u2019t vote this time.")).toHaveCount(
      0,
    );

    await expect(
      page.getByRole("button", { name: "Reopen voting" }),
    ).toBeVisible();
  });
});
