// spec: specs/07-close-and-reveal.md § 1.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("End voting", () => {
  test("Dashboard lists the ended poll under Settled with its result", async ({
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

    await page.goto("/dashboard");

    await expect(page.getByText("1 open · 0 settled")).toBeVisible();
    await expect(page.getByText(/no settled polls/i)).toBeVisible();

    await page.goto(poll.creatorPath);
    await page.getByRole("button", { name: "End voting" }).click();
    await expect(
      page.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();

    await page.goto("/dashboard");

    await expect(page.getByText("0 open · 1 settled")).toBeVisible();

    const settledRegion = page.getByRole("region", { name: "Settled" });
    const settledCard = settledRegion
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: poll.title }) });
    await expect(settledCard.getByText("Detroit-style won")).toBeVisible();
    await expect(settledCard.getByText("6 votes")).toBeVisible();

    const needsYou = page.getByRole("region", { name: "Needs you" });
    await expect(
      needsYou.getByRole("heading", { name: poll.title }),
    ).toHaveCount(0);
  });
});
