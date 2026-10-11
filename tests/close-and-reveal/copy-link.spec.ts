/// <reference lib="dom" />
// spec: specs/07-close-and-reveal.md § 10.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Copy actions", () => {
  test("Copy link copies only the poll URL and differs from Copy result", async ({
    page,
    context,
    creator,
    seedPoll,
    baseURL,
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
    await expect(page.getByText("Result copied")).toBeVisible();
    const clipboardA = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );

    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByText("Link copied")).toBeVisible();
    const clipboardB = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );

    expect(clipboardB).toBe(new URL(poll.votePath, baseURL).toString());

    expect(clipboardA).not.toBe(clipboardB);
  });
});
