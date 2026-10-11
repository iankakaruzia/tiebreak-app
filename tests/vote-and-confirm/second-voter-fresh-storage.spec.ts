// spec: specs/04-vote-and-confirm.md § 5.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Returning voter", () => {
  test("A second browser with fresh storage can vote and totals rise by one", async ({
    page,
    seedPoll,
  }) => {
    // 1. Fixture: default open poll. Cast as voter A (Pepperoni). Clear localStorage (or use a new context) and reload.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    // Vote as voter A (Pepperoni) — 6 seeded votes → 7
    await page.goto(poll.votePath);
    await page.getByRole("textbox", { name: "Your name" }).fill("Voter A");
    await page
      .getByRole("group", { name: "Pick one" })
      .getByRole("radio", { name: "Pepperoni" })
      .check();
    await page.getByRole("button", { name: /cast my vote/i }).click();
    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Yes, cast it" }).click();
    await expect(page.getByText(/vote counted/i)).toBeVisible();
    await expect(page.getByText("7 votes").first()).toBeVisible();

    // Clear localStorage to simulate a fresh browser
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // expect: A fresh ballot appears with nothing preselected and no name prefilled
    await expect(page.getByRole("group", { name: "Pick one" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Your name" })).toHaveValue(
      "",
    );
    const radios = page.getByRole("radio");
    for (const radio of await radios.all()) {
      const isOptionRadio =
        (await radio.getAttribute("name"))?.startsWith("option") ?? false;
      if (isOptionRadio) {
        await expect(radio).not.toBeChecked();
      }
    }

    // 2. Vote as voter B for Margherita.
    await page.getByRole("textbox", { name: "Your name" }).fill("Voter B");
    await page
      .getByRole("group", { name: "Pick one" })
      .getByRole("radio", { name: "Margherita" })
      .check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog2 = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog2).toBeVisible();
    await dialog2.getByRole("button", { name: "Yes, cast it" }).click();

    await expect(page.getByText(/vote counted/i)).toBeVisible();

    // expect: Totals go 6 -> 7 -> 8 votes; Margherita shows 2 votes
    await expect(page.getByText("8 votes").first()).toBeVisible();
    await expect(page.getByText("2 votes")).toBeVisible();
  });
});
