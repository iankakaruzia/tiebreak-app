// spec: specs/04-vote-and-confirm.md § 2.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Identity and ballot", () => {
  test("Cast button restates and follows the changed choice", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Enter 'Sam', select Pepperoni, then Margherita, then Detroit-style.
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

    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    const castButton = page.getByRole("button", { name: /cast my vote/i });

    await page.getByRole("radio", { name: "Pepperoni" }).check();
    // expect: Button text goes 'Cast my vote for Pepperoni'
    await expect(castButton).toHaveText("Cast my vote for Pepperoni");
    // expect: Only one option radio is checked at any time
    await expect(page.getByRole("radio", { name: "Pepperoni" })).toBeChecked();
    await expect(
      page.getByRole("radio", { name: "Margherita" }),
    ).not.toBeChecked();
    await expect(
      page.getByRole("radio", { name: "Detroit-style" }),
    ).not.toBeChecked();

    await page.getByRole("radio", { name: "Margherita" }).check();
    // expect: Button text goes '... for Margherita'
    await expect(castButton).toHaveText("Cast my vote for Margherita");
    await expect(page.getByRole("radio", { name: "Margherita" })).toBeChecked();
    await expect(
      page.getByRole("radio", { name: "Pepperoni" }),
    ).not.toBeChecked();

    await page.getByRole("radio", { name: "Detroit-style" }).check();
    // expect: Button text goes '... for Detroit-style'
    await expect(castButton).toHaveText("Cast my vote for Detroit-style");
    await expect(
      page.getByRole("radio", { name: "Detroit-style" }),
    ).toBeChecked();
    await expect(
      page.getByRole("radio", { name: "Margherita" }),
    ).not.toBeChecked();
  });
});
