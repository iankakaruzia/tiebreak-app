/// <reference lib="dom" />
// spec: specs/07-close-and-reveal.md § 10.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Copy actions", () => {
  test("Copy result when nobody voted", async ({
    page,
    context,
    creator,
    seedPoll,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      title: "Where are we eating on Friday?",
      options: ["Tacos", "Ramen"],
    });

    await page.goto(poll.creatorPath);
    await page.getByRole("button", { name: "Copy result" }).click();

    const clipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );

    expect(clipboardText).toMatch(
      /Where are we eating on Friday\? → No votes were cast\./,
    );
    expect(clipboardText).toContain(`/p/${poll.id}`);

    await expect(page.getByText("Result copied")).toBeVisible();
  });
});
