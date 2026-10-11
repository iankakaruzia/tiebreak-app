// spec: specs/06-live-race.md § 11.3
// seed: tests/seed.spec.ts
// bug: B13

import { expect, test } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme("[KNOWN GAP] A failed background refresh does not raise a raw error toast", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      title: "Pizza night: what are we ordering?",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.clock.install();
    await page.goto(poll.creatorPath);

    await page.route("**/api/trpc/polls.getCreatorPoll**", (route) =>
      route.fulfill({ status: 500, body: "Internal Server Error" }),
    );

    const failedRefresh = page.waitForResponse(
      (response) =>
        response.url().includes("/api/trpc/polls.getCreatorPoll") &&
        response.status() === 500,
    );
    await page.clock.runFor(5000);
    await failedRefresh;

    const notificationsRegion = page.getByRole("region", {
      name: "Notifications",
    });
    await expect(
      notificationsRegion.getByText(
        /TRPCClientError|Internal Server Error|retry/i,
      ),
    ).toHaveCount(0);

    await expect(
      page
        .getByRole("region", { name: "Leading option" })
        .getByText("3 of 6 votes"),
    ).toBeVisible();
  });
});
