// spec: specs/05-suggest-and-moderate.md § 10.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Responsive (creator)", () => {
  test("Pending card is usable at 320px width", async ({
    page,
    creator,
    seedPoll,
  }) => {
    test.fixme(
      true,
      "[KNOWN GAP B44] An unbroken pending label overflows the creator poll page at 320px",
    );

    const longLabel = "a".repeat(80);
    const poll = await seedPoll({
      creatorId: creator.id,
      options: [
        "Tacos",
        {
          label: longLabel,
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(poll.creatorPath);

    const scrollWidth = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(scrollWidth).toBeLessThanOrEqual(320);

    const samCard = page.getByRole("region", { name: "Suggestion from Sam" });
    await expect(samCard).toBeVisible();

    const addItButton = samCard.getByRole("button", { name: "Add it" });
    const notThisTimeButton = samCard.getByRole("button", {
      name: "Not this time",
    });

    await expect(addItButton).toBeVisible();
    await expect(notThisTimeButton).toBeVisible();

    const addItBox = await addItButton.boundingBox();
    expect(addItBox?.height).toBeGreaterThanOrEqual(44);
    const notThisTimeBox = await notThisTimeButton.boundingBox();
    expect(notThisTimeBox?.height).toBeGreaterThanOrEqual(44);

    await notThisTimeButton.click();

    const receipt = page.getByRole("group", { name: "Declined suggestion" });
    await expect(receipt).toBeVisible();

    const scrollWidthAfter = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(scrollWidthAfter).toBeLessThanOrEqual(320);

    const undoButton = receipt.getByRole("button", { name: "Undo" });
    await expect(undoButton).toBeVisible();
    const undoBox = await undoButton.boundingBox();
    expect(undoBox?.height).toBeGreaterThanOrEqual(44);
  });
});
