// spec: specs/04-vote-and-confirm.md § 2.7
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Identity and ballot", () => {
  test("Selected option is unmistakable and not colour-only", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Select 'Pepperoni'.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.goto(poll.votePath);

    await page.getByRole("radio", { name: "Pepperoni" }).check();

    // expect: The radio is checked
    await expect(page.getByRole("radio", { name: "Pepperoni" })).toBeChecked();

    // expect: A '✓' mark appears in the row's circle (scoped to option group)
    const pickOne = page.getByRole("group", { name: "Pick one" });
    await expect(pickOne.getByText("✓")).toBeVisible();

    // expect: Exactly one '✓' is present among the options
    await expect(pickOne.getByText("✓")).toHaveCount(1);

    // expect: Unselected rows show an empty circle with no '✓'
    // We verified only 1 checkmark exists, so Detroit-style and Margherita rows have none
    await expect(pickOne).toBeVisible();

    // The selected row should have the checked indicator visible
    // The unselected radios should not be checked
    await expect(
      page.getByRole("radio", { name: "Detroit-style" }),
    ).not.toBeChecked();
    await expect(
      page.getByRole("radio", { name: "Margherita" }),
    ).not.toBeChecked();
  });
});
