// spec: specs/05-suggest-and-moderate.md § 1.3
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggest entry point", () => {
  test("Trigger is available on the race screen after voting", async ({
    page,
    seedPoll,
    creator,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: ["Tacos", "Ramen"],
    });

    await page.goto(poll.votePath);

    await page.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await page.getByRole("radio", { name: "Tacos" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const confirmDialog = page.getByRole("dialog", {
      name: /lock in your vote/i,
    });
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "Yes, cast it" }).click();

    await expect(page.getByText(/vote counted, Riley/i)).toBeVisible();
    await expect(page.getByText(/you picked Tacos/i)).toBeVisible();

    const trigger = page.getByRole("button", {
      name: "Suggest something else",
    });
    await expect(trigger).toBeVisible();

    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("textbox", { name: "Your idea" }).fill("Pho");
    await dialog.getByRole("button", { name: "Send suggestion" }).click();

    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByText(`Your suggestion “Pho” is waiting on ${creator.name}.`),
    ).toBeVisible();

    await page.goto(poll.creatorPath);
    await expect(
      page.getByRole("region", { name: "Suggestion from Riley" }),
    ).toBeVisible();
  });
});
