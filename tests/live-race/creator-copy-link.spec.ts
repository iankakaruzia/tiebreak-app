// spec: specs/06-live-race.md § 6.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Creator view", () => {
  test("Share strip shows the real origin and Copy link copies it", async ({
    page,
    baseURL,
    creator,
    seedPoll,
  }) => {
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);

    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      title: "Pizza night: what are we ordering?",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.goto(poll.creatorPath);

    const shareRegion = page.getByRole("region", { name: "Share" });
    const voteUrl = new URL(poll.votePath, baseURL);

    await expect(
      shareRegion.getByText(`${voteUrl.host}${voteUrl.pathname}`),
    ).toBeVisible();

    await shareRegion.getByRole("button", { name: /copy link/i }).click();

    const clipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(clipboardText).toBe(voteUrl.toString());

    await expect(
      page.getByRole("status").getByText("Link copied"),
    ).toBeVisible();
  });
});
