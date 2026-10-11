// spec: specs/05-suggest-and-moderate.md § 1.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggest entry point", () => {
  test("Trigger hidden when poll has a waiting suggestion from this voter", async ({
    page,
    seedPoll,
    asVoter,
  }) => {
    const poll = await seedPoll({
      options: [
        "Tacos",
        {
          label: "Pho",
          suggestedBy: "Riley",
          suggestionStatus: "pending",
        },
      ],
    });

    await asVoter(poll.id, `e2e-suggester-${poll.optionIds.Pho}`);

    await page.goto(poll.votePath);

    await expect(
      page.getByText("Your suggestion “Pho” is waiting on Casey Tester."),
    ).toBeVisible();

    await expect(
      page.getByRole("button", { name: "Suggest something else" }),
    ).toHaveCount(0);
  });
});
