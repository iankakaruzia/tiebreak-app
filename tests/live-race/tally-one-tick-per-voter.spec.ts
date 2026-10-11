// spec: specs/06-live-race.md § 1.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Leader and tally", () => {
  test("Tally draws one tick per voter, lit for the leader's votes", async ({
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

    await page.goto(poll.creatorPath);

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const tally = leaderCard.getByTestId("tally");

    await expect(tally).toHaveAttribute("aria-hidden", "true");

    const litTicks = tally.locator(".bg-butter");
    const unlitTicks = tally.locator(".bg-tangerine-deep");
    await expect(litTicks).toHaveCount(3);
    await expect(unlitTicks).toHaveCount(3);

    const allTicks = await tally.locator("span").all();
    expect(allTicks).toHaveLength(6);
    for (let i = 0; i < allTicks.length; i++) {
      const classes = (await allTicks[i]?.getAttribute("class")) ?? "";
      if (i < 3) {
        expect(classes).toContain("bg-butter");
      } else {
        expect(classes).toContain("bg-tangerine-deep");
      }
    }

    const tallyBox = await tally.boundingBox();
    expect(tallyBox).not.toBeNull();
    for (const tick of allTicks) {
      const box = await tick.boundingBox();
      if (box && tallyBox) {
        expect(box.width).toBeLessThan(tallyBox.width);
      }
    }

    const poll2 = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 4 },
        { label: "Ramen", votes: 1 },
      ],
    });

    await page.goto(poll2.creatorPath);

    const tally2 = page
      .getByRole("region", { name: "Leading option" })
      .getByTestId("tally");

    await expect(tally2.locator(".bg-butter")).toHaveCount(4);
    await expect(tally2.locator(".bg-tangerine-deep")).toHaveCount(1);

    const leaderCard2 = page.getByRole("region", { name: "Leading option" });
    await expect(leaderCard2.getByText("80%")).toBeVisible();
    await expect(
      leaderCard2.getByText("4 of 5 votes · ahead by 3"),
    ).toBeVisible();
    await expect(
      page.getByText("5 votes in — Tacos is pulling ahead"),
    ).toBeVisible();
  });
});
