// spec: specs/05-suggest-and-moderate.md § 7.7
// seed: tests/seed.voter.spec.ts
// bug: B18

import { expect, test } from "../fixtures";

test.describe("Decline and undo", () => {
  test.fixme(// B18: Approved suggestions show no credit on the ballot
  "[KNOWN GAP] Public ballot shows no 'Suggested by' credit", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      options: [
        "Tacos",
        { label: "Pho", suggestedBy: "Sam", suggestionStatus: "approved" },
      ],
      suggestionsEnabled: true,
    });

    await page.goto(poll.votePath);

    await expect(page.getByRole("radio", { name: "Pho" })).toBeVisible();

    await expect(page.getByText("Suggested by Sam")).toHaveCount(0);

    await page.getByRole("radio", { name: "Pho" }).check();
    await page.getByRole("textbox", { name: "Your name" }).fill("Alex");
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const confirmDialog = page.getByRole("dialog", {
      name: /lock in your vote/i,
    });
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole("button", { name: "Yes, cast it" }).click();

    await expect(page.getByText(/vote counted, Alex/i)).toBeVisible();
    await expect(page.getByText("Suggested by Sam")).toBeVisible();
  });
});
