// spec: specs/08-hardening.md § 8.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { expectTealFocusRing, tabTo } from "./helpers";

test.describe("Keyboard and focus: creator", () => {
  test("Focus ring on dashboard and creator page controls", async ({
    page,
    creator,
    seedPoll,
  }) => {
    test.slow();
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 2 },
        "Ramen",
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/dashboard");
    const banner = page.getByRole("banner");
    const viewLiveResults = page.getByRole("link", {
      name: "View live results",
    });
    await expect(viewLiveResults).toBeVisible();

    for (const [name, control] of [
      ["wordmark", banner.getByRole("link", { name: "Tiebreak home" })],
      ["New poll", banner.getByRole("link", { name: "New poll" })],
      ["account button", banner.getByRole("button", { name: creator.name })],
      ["View live results", viewLiveResults],
    ] as const) {
      await tabTo(page, control);
      await expectTealFocusRing(page, name);
    }

    await page.goto(poll.creatorPath);
    const suggestion = page.getByRole("region", {
      name: "Suggestion from Sam",
    });
    await expect(suggestion).toBeVisible();
    for (const [name, control] of [
      ["Add it", suggestion.getByRole("button", { name: "Add it" })],
      [
        "Not this time",
        suggestion.getByRole("button", { name: "Not this time" }),
      ],
      ["End voting", page.getByRole("button", { name: "End voting" })],
    ] as const) {
      await tabTo(page, control);
      await expectTealFocusRing(page, name);
    }
  });
});
