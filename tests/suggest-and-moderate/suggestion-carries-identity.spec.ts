// spec: specs/05-suggest-and-moderate.md § 4.6
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggestion rules", () => {
  test("Suggestion carries the voter's name and avatar to the creator", async ({
    page,
    seedPoll,
    creator,
    browser,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      suggestionsEnabled: true,
      options: ["Tacos", "Ramen"],
    });

    const voterContext = await browser.newContext();
    const voterPage = await voterContext.newPage();
    await voterPage.goto(poll.votePath);

    await voterPage
      .getByRole("radiogroup", { name: "Pick a face" })
      .getByRole("radio", { name: "Face 3" })
      .click();

    await voterPage
      .getByRole("radiogroup", { name: "Pick a colour" })
      .getByRole("radio", { name: "Teal" })
      .click();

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

    await voterContext.close();

    await page.goto(poll.creatorPath);
    await expect(
      page.getByRole("region", { name: "Suggestion from Riley" }),
    ).toBeVisible();
    await expect(page.getByText("Riley suggested: “Hawaiian”")).toBeVisible();

    const avatarImg = page
      .getByRole("region", { name: "Suggestion from Riley" })
      .locator("img");
    await expect(avatarImg).toBeVisible();
    await expect(avatarImg).toHaveAttribute(
      "src",
      "https://api.dicebear.com/9.x/micah/svg?seed=Kai&backgroundColor=cbe2d8",
    );
  });
});
