// spec: specs/05-suggest-and-moderate.md § 5.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Pending card", () => {
  test("New suggestion appears without refresh within the 5s poll", async ({
    page,
    creator,
    seedPoll,
    browser,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      options: ["Tacos", "Ramen"],
    });

    await page.goto(poll.creatorPath);

    await expect(
      page.getByRole("region", { name: /suggestion from/i }),
    ).toHaveCount(0);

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

    await voterContext.close();

    await expect(
      page.getByRole("region", { name: "Suggestion from Riley" }),
    ).toBeVisible({ timeout: 12000 });
  });
});
