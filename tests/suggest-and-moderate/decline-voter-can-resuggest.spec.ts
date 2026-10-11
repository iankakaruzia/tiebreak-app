// spec: specs/05-suggest-and-moderate.md § 7.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Decline and undo", () => {
  test("Declined voter loses the waiting message and can suggest again", async ({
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

    const voterDialog = voterPage.getByRole("dialog", {
      name: "Suggest something else",
    });
    await expect(voterDialog).toBeVisible();
    await voterDialog
      .getByRole("textbox", { name: "Your idea" })
      .fill("Hawaiian");
    await voterDialog.getByRole("button", { name: "Send suggestion" }).click();
    await expect(voterDialog).toHaveCount(0);
    await expect(
      voterPage.getByText(
        "Your suggestion “Hawaiian” is waiting on Casey Tester.",
      ),
    ).toBeVisible();

    await page.goto(poll.creatorPath);
    const rileyCard = page.getByRole("region", {
      name: "Suggestion from Riley",
    });
    await expect(rileyCard).toBeVisible();
    await rileyCard.getByRole("button", { name: "Not this time" }).click();
    await expect(
      page.getByRole("group", { name: "Declined suggestion" }),
    ).toBeVisible();

    await voterPage.reload();

    await expect(voterPage.getByText(/is waiting on/)).toHaveCount(0);
    await expect(
      voterPage.getByRole("button", { name: "Suggest something else" }),
    ).toBeVisible();

    await expect(
      voterPage.getByRole("radio", { name: "Hawaiian" }),
    ).toHaveCount(0);

    await voterPage
      .getByRole("button", { name: "Suggest something else" })
      .click();
    const dialog2 = voterPage.getByRole("dialog", {
      name: "Suggest something else",
    });
    await expect(dialog2).toBeVisible();
    await dialog2.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await dialog2.getByRole("textbox", { name: "Your idea" }).fill("Hawaiian");
    await dialog2.getByRole("button", { name: "Send suggestion" }).click();

    await expect(dialog2).toHaveCount(0);
    await expect(
      voterPage.getByText(
        "Your suggestion “Hawaiian” is waiting on Casey Tester.",
      ),
    ).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole("region", { name: "Suggestion from Riley" }),
    ).toBeVisible();

    await voterContext.close();
  });
});
