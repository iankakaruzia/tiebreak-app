// spec: specs/07-close-and-reveal.md § 3.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Auto-close on owner surfaces", () => {
  test("Expired poll settles when the dashboard is read", async ({
    page,
    creator,
    seedPoll,
  }) => {
    await seedPoll({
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

    await seedPoll({
      creatorId: creator.id,
      title: "Lunch spot",
      state: "expired",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });

    await page.goto("/dashboard");

    await expect(page.getByText("1 open · 1 settled")).toBeVisible();

    const settledRegion = page.getByRole("region", { name: "Settled" });
    const lunchCard = settledRegion
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "Lunch spot" }) });
    await expect(lunchCard.getByText("Tacos won")).toBeVisible();
    await expect(lunchCard.getByText("3 votes")).toBeVisible();

    const openRegion = page.getByRole("region", {
      name: /needs you|still open/i,
    });
    await expect(
      openRegion.getByRole("heading", {
        name: "Pizza night: what are we ordering?",
      }),
    ).toBeVisible();
  });
});
