// spec: specs/04-vote-and-confirm.md § 2.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Identity and ballot", () => {
  test.fixme("Cast button stays reachable while a long ballot scrolls on a small screen", async ({
    // B36: The cast button is not sticky on long ballots.
    page,
    seedPoll,
  }) => {
    // 1. Fixture: seedPoll with 12 options (Option 1..Option 12), viewport 320x568.
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: Array.from({ length: 12 }, (_, i) => `Option ${i + 1}`),
    });

    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(poll.votePath);

    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page
      .getByRole("group", { name: "Pick one" })
      .getByRole("radio", { name: "Option 1", exact: true })
      .check();

    const castButton = page.getByRole("button", { name: /cast my vote/i });
    await expect(castButton).toBeEnabled();

    // expect: Cast button is within the viewport (sticky at the bottom) at scroll position 0
    const boxAtTop = await castButton.boundingBox();
    expect(boxAtTop).not.toBeNull();
    expect(boxAtTop?.y + boxAtTop?.height).toBeLessThanOrEqual(568 + 1);

    // 2. Scroll to the bottom of the page.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    // expect: The cast button remains visible and clickable at the bottom
    await expect(castButton).toBeInViewport();
    const boxAtBottom = await castButton.boundingBox();
    expect(boxAtBottom).not.toBeNull();
    expect(boxAtBottom?.y + boxAtBottom?.height).toBeLessThanOrEqual(568 + 1);

    // Scroll to the middle
    await page.evaluate(() =>
      window.scrollTo(0, document.body.scrollHeight / 2),
    );

    // expect: The cast button remains visible and clickable at the middle
    await expect(castButton).toBeInViewport();
    const boxAtMiddle = await castButton.boundingBox();
    expect(boxAtMiddle).not.toBeNull();
    expect(boxAtMiddle?.y + boxAtMiddle?.height).toBeLessThanOrEqual(568 + 1);
  });
});
