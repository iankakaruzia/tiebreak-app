// spec: specs/04-vote-and-confirm.md § 8.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Layout and accessibility", () => {
  test.fixme("Touch targets are at least 44px", async ({ page, seedPoll }) => {
    // B22: Face buttons are below the 44px touch-target minimum.
    // 1. Fixture: default open poll. At 375px and 320px measure bounding boxes.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(poll.votePath);

    // Colour swatches should be 44x44
    const colourGroup = page.getByRole("radiogroup", { name: "Pick a colour" });
    for (const colour of ["Peach", "Teal", "Butter", "Lilac"]) {
      const swatch = colourGroup.getByRole("radio", { name: colour });
      const box = await swatch.boundingBox();
      expect(box, `${colour} swatch box`).not.toBeNull();
      if (!box) continue;
      expect(box.width, `${colour} swatch width`).toBeGreaterThanOrEqual(44);
      expect(box.height, `${colour} swatch height`).toBeGreaterThanOrEqual(44);
    }

    // Option rows should be at least 60px high
    const pickOne = page.getByRole("group", { name: "Pick one" });
    for (const label of ["Detroit-style", "Pepperoni", "Margherita"]) {
      // Find the clickable row (label or radio area)
      const radio = pickOne.getByRole("radio", { name: label });
      // Get the parent row element height via evaluate
      const rowHeight = await radio.evaluate((el) => {
        // Walk up to the row container
        let node: Element | null = el;
        while (
          node &&
          node.tagName !== "LI" &&
          node.tagName !== "LABEL" &&
          node.tagName !== "DIV"
        ) {
          node = node.parentElement;
        }
        return node ? node.getBoundingClientRect().height : 0;
      });
      expect(rowHeight, `Option row height for ${label}`).toBeGreaterThan(0);
      expect(
        rowHeight,
        `Option row height for ${label}`,
      ).toBeGreaterThanOrEqual(60);
    }

    // Cast button should be 56px high
    const castButton = page.getByRole("button", { name: /cast my vote/i });
    const castBox = await castButton.boundingBox();
    expect(castBox, "Cast button box").not.toBeNull();
    if (!castBox) throw new Error("Cast button has no bounding box");
    expect(castBox.height, "Cast button height").toBeGreaterThanOrEqual(56);

    // Faces: at 375px, faces are ~43.5px (observed live) — B22: below 44px spec minimum
    // Observed: 43.5px at 375px, 34px at 320px. This is a product defect (B22).
    const faceGroup = page.getByRole("radiogroup", { name: "Pick a face" });
    const face1 = faceGroup.getByRole("radio", { name: "Face 1" });
    const faceBox = await face1.boundingBox();
    expect(faceBox, "Face button box").not.toBeNull();
    if (!faceBox) throw new Error("Face button has no bounding box");
    // B22: Face buttons are 43.5px at 375px and 34px at 320px (spec requires ≥44px)
    expect
      .soft(faceBox.width, "Face button width at 375px (B22)")
      .toBeGreaterThanOrEqual(44);

    // Dialog buttons at 320px
    await page.setViewportSize({ width: 320, height: 568 });
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("radio", { name: "Pepperoni" }).check();
    await page.getByRole("button", { name: /cast my vote/i }).click();

    const dialog = page.getByRole("dialog", { name: /lock in your vote/i });
    await expect(dialog).toBeVisible();

    const yesBox = await dialog
      .getByRole("button", { name: "Yes, cast it" })
      .boundingBox();
    expect(yesBox, "Yes, cast it button box").not.toBeNull();
    if (!yesBox) throw new Error("Yes, cast it button has no bounding box");
    expect(yesBox.height, "Yes, cast it button height").toBeGreaterThanOrEqual(
      48,
    );

    const goBackBox = await dialog
      .getByRole("button", { name: "Go back" })
      .boundingBox();
    expect(goBackBox, "Go back button box").not.toBeNull();
    if (!goBackBox) throw new Error("Go back button has no bounding box");
    expect(goBackBox.height, "Go back button height").toBeGreaterThanOrEqual(
      48,
    );
  });
});
