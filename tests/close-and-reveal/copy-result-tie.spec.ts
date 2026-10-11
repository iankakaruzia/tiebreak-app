/// <reference lib="dom" />
// spec: specs/07-close-and-reveal.md § 10.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Copy actions", () => {
  test("Copy result for a tie", async ({
    page,
    context,
    creator,
    seedPoll,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      title: "Tie test",
      options: [
        { label: "Cats", votes: ["Ann"] },
        { label: "Dogs", votes: ["Bob"] },
      ],
    });

    await page.goto(poll.creatorPath);
    await page.getByRole("button", { name: "Copy result" }).click();
    await expect(page.getByText("Result copied")).toBeVisible();

    const clipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );

    expect(clipboardText).toMatch(
      /Tie test → Tied at 1 votes each: Cats and Dogs, out of 2 votes\./,
    );
    expect(clipboardText).toContain(`/p/${poll.id}`);

    const threeWay = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      title: "Three way",
      options: [
        { label: "A", votes: ["Ann"] },
        { label: "B", votes: ["Bob"] },
        { label: "C", votes: ["Cy"] },
      ],
    });
    await page.goto(threeWay.creatorPath);
    await page.getByRole("button", { name: "Copy result" }).click();
    await expect(page.getByText("Result copied")).toBeVisible();
    const threeWayClipboard = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(threeWayClipboard).toMatch(
      /Three way → Tied at 1 votes each: A, B, C, out of 3 votes\./,
    );
  });
});
