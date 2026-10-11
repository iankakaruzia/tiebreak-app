// spec: specs/05-suggest-and-moderate.md § 3.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Sending a suggestion", () => {
  test("Server failure shows a retry message and keeps the text", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      suggestionsEnabled: true,
      creatorName: "Morgan",
    });

    await page.goto(poll.votePath);

    await page.route("**/api/trpc/polls.suggest**", (route) => {
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          error: {
            message: "Internal server error",
            code: -32603,
            data: { code: "INTERNAL_SERVER_ERROR", httpStatus: 500 },
          },
        }),
      });
    });

    await page.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("textbox", { name: "Your idea" }).fill("Hawaiian");
    await dialog.getByRole("button", { name: "Send suggestion" }).click();

    await expect(
      dialog.getByRole("alert").filter({
        hasText: /could not send your suggestion\. try again\./i,
      }),
    ).toBeVisible();

    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("textbox", { name: "Your idea" }),
    ).toHaveValue("Hawaiian");

    await expect(
      dialog.getByRole("button", { name: "Send suggestion" }),
    ).toBeEnabled();

    await page.unroute("**/api/trpc/polls.suggest**");
    await dialog.getByRole("button", { name: "Send suggestion" }).click();

    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByText("Your suggestion “Hawaiian” is waiting on Morgan."),
    ).toBeVisible();
  });
});
