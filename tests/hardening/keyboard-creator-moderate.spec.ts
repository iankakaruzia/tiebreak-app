// spec: specs/08-hardening.md § 8.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { expectFocusTrappedIn, expectTealFocusRing, tabTo } from "./helpers";

test.describe("Keyboard and focus: creator", () => {
  test("Creator moderates a suggestion and ends voting by keyboard", async ({
    page,
    creator,
    seedPoll,
  }) => {
    test.slow();
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });
    await page.goto(poll.creatorPath);
    const suggestion = page.getByRole("region", {
      name: "Suggestion from Sam",
    });
    await expect(suggestion).toBeVisible();

    const approve = suggestion.getByRole("button", { name: "Add it" });
    const decline = suggestion.getByRole("button", { name: "Not this time" });
    await tabTo(page, approve);
    await expectTealFocusRing(page, "Add it");
    await page.keyboard.press("Tab");
    await expect(decline).toBeFocused();
    await expectTealFocusRing(page, "Not this time");

    await page.keyboard.press("Shift+Tab");
    await expect(approve).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(suggestion).toHaveCount(0);
    await expect(
      page
        .getByRole("region", { name: "Other options" })
        .getByText("Just order salads"),
    ).toBeVisible();

    await tabTo(page, page.getByRole("button", { name: "End voting" }));
    await expectTealFocusRing(page, "End voting");
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { level: 1, name: "It’s settled." }),
    ).toBeVisible();

    const reopen = page.getByRole("button", { name: "Reopen voting" });
    await tabTo(page, reopen);
    await expectTealFocusRing(page, "Reopen voting");
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Reopen voting?" });
    await expect(dialog).toBeVisible();
    await expectFocusTrappedIn(dialog, [
      "Tab",
      "Tab",
      "Tab",
      "Tab",
      "Shift+Tab",
    ]);

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(reopen).toBeFocused();
  });
});
