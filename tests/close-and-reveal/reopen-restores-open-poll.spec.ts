// spec: specs/07-close-and-reveal.md § 11.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Reopen", () => {
  test("Reopen with a valid time returns the poll to open on the creator page", async ({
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
    await page.getByRole("button", { name: "Reopen voting" }).click();

    const dialog = page.getByRole("dialog", { name: "Reopen voting?" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: "Reopen voting" }).click();

    await expect(page.getByText("Voting open")).toBeVisible();
    await expect(page.getByText(/closes tomorrow at/i)).toBeVisible();

    await expect(page.getByRole("heading", { name: "The race" })).toBeVisible();
    await expect(page.getByText(/In the lead/i)).toBeVisible();
    const leaderCard = page.getByRole("region", { name: "Leading option" });
    await expect(
      leaderCard.getByRole("heading", { name: "Detroit-style" }),
    ).toBeVisible();
    await expect(
      leaderCard.getByText("3 of 6 votes · ahead by 1"),
    ).toBeVisible();

    await expect(
      page.getByRole("button", { name: "End voting" }),
    ).toBeVisible();
    await expect(page.getByRole("listitem", { name: "Priya" })).toHaveCount(0);
    await expect(page.getByRole("listitem", { name: "Ada" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Copy result" })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("button", { name: "Reopen voting" }),
    ).toHaveCount(0);
  });
});
