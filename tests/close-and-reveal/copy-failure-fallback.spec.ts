// spec: specs/07-close-and-reveal.md § 10.5
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Copy actions", () => {
  test("Clipboard failure announces the fallback", async ({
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

    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: () => Promise.reject(new Error("Clipboard denied")),
          readText: () => Promise.reject(new Error("Clipboard denied")),
        },
      });
    });

    await page.goto(poll.creatorPath);

    await page.getByRole("button", { name: "Copy result" }).click();

    await expect(
      page.getByText("Could not copy. Copy the result by hand."),
    ).toBeVisible();

    await page.getByRole("button", { name: "Copy link" }).click();

    await expect(
      page.getByText("Could not copy. Copy the link by hand."),
    ).toBeVisible();
  });
});
