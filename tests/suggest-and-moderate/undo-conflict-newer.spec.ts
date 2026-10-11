// spec: specs/05-suggest-and-moderate.md § 7.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Decline and undo", () => {
  test("Undo after the voter sent a newer suggestion shows a conflict", async ({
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

    const dialog1 = voterPage.getByRole("dialog", {
      name: "Suggest something else",
    });
    await expect(dialog1).toBeVisible();
    await dialog1.getByRole("textbox", { name: "Your idea" }).fill("Hawaiian");
    await dialog1.getByRole("button", { name: "Send suggestion" }).click();
    await expect(dialog1).toHaveCount(0);

    await page.goto(poll.creatorPath);
    const rileyCard = page.getByRole("region", {
      name: "Suggestion from Riley",
    });
    await expect(rileyCard).toBeVisible();
    await rileyCard.getByRole("button", { name: "Not this time" }).click();
    const receipt = page.getByRole("group", { name: "Declined suggestion" });
    await expect(receipt).toBeVisible();

    await voterPage.reload();
    await expect(
      voterPage.getByRole("button", { name: "Suggest something else" }),
    ).toBeVisible();
    await voterPage
      .getByRole("button", { name: "Suggest something else" })
      .click();

    const dialog2 = voterPage.getByRole("dialog", {
      name: "Suggest something else",
    });
    await expect(dialog2).toBeVisible();
    await dialog2.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await dialog2.getByRole("textbox", { name: "Your idea" }).fill("Pho");
    await dialog2.getByRole("button", { name: "Send suggestion" }).click();
    await expect(dialog2).toHaveCount(0);

    await receipt.getByRole("button", { name: "Undo" }).click();

    await expect(
      page.getByRole("status").filter({
        hasText: /Riley has sent a newer suggestion\./i,
      }),
    ).toBeVisible();

    await expect(receipt).toHaveCount(0);
    const raceHeading = page.getByRole("heading", { name: /the race/i });
    await expect(raceHeading).toBeFocused();

    await expect(
      page.getByRole("region", { name: "Suggestion from Riley" }),
    ).toBeVisible();
    await expect(page.getByText("Riley suggested: “Pho”")).toBeVisible();
    await expect(page.getByText("Riley suggested: “Hawaiian”")).toHaveCount(0);

    await voterContext.close();
  });
});
