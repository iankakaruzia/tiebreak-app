// spec: specs/05-suggest-and-moderate.md § 6.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Approve", () => {
  test("Add it puts the option on the race with 0 votes and credit", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      options: [
        "Detroit-style",
        "Pepperoni",
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.goto(poll.creatorPath);

    const samCard = page.getByRole("region", { name: "Suggestion from Sam" });
    await expect(samCard).toBeVisible();

    await samCard.getByRole("button", { name: "Add it" }).click();

    await expect(samCard).toHaveCount(0);

    const race = page.getByRole("region", { name: "Other options" });
    await expect(race.getByText("Just order salads")).toBeVisible();
    await expect(race.getByText("Suggested by Sam")).toBeVisible();
    const saladsRow = race
      .getByRole("listitem")
      .filter({ hasText: "Just order salads" });
    await expect(saladsRow.getByText("0 votes")).toBeVisible();

    await expect(
      page.getByRole("status").filter({
        hasText: /just order salads added to the ballot with 0 votes/i,
      }),
    ).toBeVisible();

    const raceHeading = page.getByRole("heading", { name: /the race/i });
    await expect(raceHeading).toBeFocused();

    const pageContent = await page.content();
    expect(pageContent.toLowerCase()).not.toContain("write-in");
    expect(pageContent.toLowerCase()).not.toContain("user-submitted");
  });
});
