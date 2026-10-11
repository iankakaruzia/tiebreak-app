// spec: specs/05-suggest-and-moderate.md § 7.6
// seed: tests/seed.spec.ts
// bug: B9

import { expect, test } from "../fixtures";

test.describe("Decline and undo", () => {
  test.fixme(// B9: A declined voter gets no feedback
  "[KNOWN GAP] Declined voter gets no feedback", async ({
    page,
    creator,
    seedPoll,
    browser,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      options: ["Tacos", "Ramen"],
      suggestionsEnabled: true,
    });

    const voterContext = await browser.newContext();
    const voterPage = await voterContext.newPage();
    await voterPage.goto(poll.votePath);

    await voterPage.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await voterPage
      .getByRole("button", { name: "Suggest something else" })
      .click();

    const dialog = voterPage.getByRole("dialog", {
      name: "Suggest something else",
    });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("textbox", { name: "Your idea" }).fill("Hawaiian");
    await dialog.getByRole("button", { name: "Send suggestion" }).click();
    await expect(dialog).toHaveCount(0);

    await page.goto(poll.creatorPath);
    const rileyCard = page.getByRole("region", {
      name: "Suggestion from Riley",
    });
    await expect(rileyCard).toBeVisible();
    await rileyCard.getByRole("button", { name: "Not this time" }).click();
    await expect(
      page.getByRole("group", { name: "Declined suggestion" }),
    ).toBeVisible();

    await expect(
      voterPage.getByText(
        "Your suggestion “Hawaiian” is waiting on Casey Tester.",
      ),
    ).toBeVisible({ timeout: 10_000 });

    await voterPage.reload();

    await expect(voterPage.getByText(/is waiting on/)).toHaveCount(0);
    await expect(
      voterPage.getByRole("button", { name: "Suggest something else" }),
    ).toBeVisible();

    await expect(voterPage.getByText(/suggestion.*declined/i)).toHaveCount(0);

    await voterContext.close();
  });
});
