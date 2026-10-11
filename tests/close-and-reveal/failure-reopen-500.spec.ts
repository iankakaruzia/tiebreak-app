// spec: specs/07-close-and-reveal.md § 12.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Failure handling", () => {
  test("Reopen request failure keeps the dialog and the poll settled", async ({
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

    await page.route("**/api/trpc/polls.reopenVoting**", (route) =>
      route.fulfill({ status: 500, body: "Internal Server Error" }),
    );

    await page.goto(poll.creatorPath);
    await page.getByRole("button", { name: "Reopen voting" }).click();

    const dialog = page.getByRole("dialog", { name: "Reopen voting?" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: "Reopen voting" }).click();

    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/could not reopen voting/i)).toBeVisible();

    await expect(page.getByText("It’s settled.")).toBeVisible();

    await page.unroute("**/api/trpc/polls.reopenVoting**");
    await dialog.getByRole("button", { name: "Reopen voting" }).click();

    await expect(page.getByText("Voting open")).toBeVisible();
  });
});
