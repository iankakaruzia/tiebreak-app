// spec: specs/05-suggest-and-moderate.md § 1.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggest entry point", () => {
  test("Trigger appears on the ballot when suggestions are enabled", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      suggestionsEnabled: true,
      creatorName: "Morgan",
    });

    await page.goto(poll.votePath);

    const trigger = page.getByRole("button", {
      name: "Suggest something else",
    });
    await expect(trigger).toBeVisible();

    const box = await trigger.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });
});
