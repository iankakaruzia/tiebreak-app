// spec: specs/05-suggest-and-moderate.md § 3.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Sending a suggestion", () => {
  test("A pending suggestion is not on the public ballot and survives reload", async ({
    page,
    seedPoll,
    browser,
  }) => {
    const poll = await seedPoll({
      suggestionsEnabled: true,
      creatorName: "Morgan",
    });

    await page.goto(poll.votePath);

    await page.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await dialog.getByRole("textbox", { name: "Your idea" }).fill("Hawaiian");
    await dialog.getByRole("button", { name: "Send suggestion" }).click();
    await expect(dialog).toHaveCount(0);

    await expect(page.getByRole("radio", { name: "Hawaiian" })).toHaveCount(0);

    await page.reload();

    await expect(
      page.getByText("Your suggestion “Hawaiian” is waiting on Morgan."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Suggest something else" }),
    ).toHaveCount(0);

    const otherContext = await browser.newContext();
    const otherPage = await otherContext.newPage();
    await otherPage.goto(poll.votePath);

    await expect(
      otherPage.getByRole("radio", { name: "Hawaiian" }),
    ).toHaveCount(0);
    await expect(otherPage.getByText("Hawaiian")).toHaveCount(0);
    await expect(otherPage.getByText(/is waiting on Morgan/)).toHaveCount(0);
    await expect(
      otherPage.getByRole("button", { name: "Suggest something else" }),
    ).toBeVisible();

    await otherContext.close();
  });
});
