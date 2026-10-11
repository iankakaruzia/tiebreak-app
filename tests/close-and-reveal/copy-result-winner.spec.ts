/// <reference lib="dom" />
// spec: specs/07-close-and-reveal.md § 10.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Copy actions", () => {
  test("Copy result for a winner", async ({
    page,
    context,
    creator,
    seedPoll,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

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

    await page.getByRole("button", { name: "Copy result" }).click();

    const clipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );

    expect(clipboardText).toMatch(
      /Pizza night: what are we ordering\? → Detroit-style wins with 3 of 6 votes\./,
    );
    expect(clipboardText).toContain(`/p/${poll.id}`);

    await expect(page.getByText("Result copied")).toBeVisible();
  });
});
