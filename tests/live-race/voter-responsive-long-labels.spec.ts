// spec: specs/06-live-race.md § 10.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { getVoterToken } from "./helpers";

const LONG_LABEL_1 =
  "Detroit-style deep dish with roasted garlic, caramelised onions and extra-sharp provolone";
const LONG_LABEL_2 =
  "Pepperoni with hot honey, pickled jalapeños and a drizzle of ranch on the side";

test.describe("Responsive (voter)", () => {
  test("Voter race has no horizontal scroll at 320px and 375px and wraps long labels", async ({
    page,
    seedPoll,
    asVoter,
  }) => {
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: LONG_LABEL_1, votes: 5 },
        { label: LONG_LABEL_2, votes: 3 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await asVoter(poll.id, getVoterToken(poll, 8));

    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(poll.votePath);

    const scrollWidth320 = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(scrollWidth320).toBeLessThanOrEqual(320 + 2);

    const percentEls = await page.locator("text=/\\d+%/").all();
    for (const el of percentEls) {
      const box = await el.boundingBox();
      if (box) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(320 + 2);
      }
    }

    const packRegion = page.getByRole("region", { name: "Other options" });
    const margheritaRow = packRegion
      .getByRole("listitem")
      .filter({ hasText: "Margherita" });
    const yourVoteChip = margheritaRow.getByText("Your vote");
    await expect(yourVoteChip).toBeVisible();
    const chipBox = await yourVoteChip.boundingBox();
    if (chipBox) {
      expect(chipBox.x).toBeGreaterThanOrEqual(0);
      expect(chipBox.x + chipBox.width).toBeLessThanOrEqual(320 + 2);
    }

    const copyLinkButton = page.getByRole("button", { name: /copy link/i });
    await expect(copyLinkButton).toBeVisible();
    const copyBox = await copyLinkButton.boundingBox();
    if (copyBox) {
      expect(copyBox.x).toBeGreaterThanOrEqual(0);
      expect(copyBox.x + copyBox.width).toBeLessThanOrEqual(320 + 2);
    }

    await page.setViewportSize({ width: 375, height: 667 });
    await page.reload();

    const scrollWidth375 = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(scrollWidth375).toBeLessThanOrEqual(375 + 2);

    const leaderCard = page.getByRole("region", { name: "Leading option" });
    const leaderBox = await leaderCard.boundingBox();
    const leaderPct = leaderCard.getByText(/\d+%/).first();
    const leaderPctBox = await leaderPct.boundingBox();
    if (leaderBox && leaderPctBox) {
      expect(leaderPctBox.x + leaderPctBox.width).toBeLessThanOrEqual(
        leaderBox.x + leaderBox.width + 2,
      );
    }

    const tally = leaderCard.getByTestId("tally");
    if (await tally.count()) {
      const tallyBox = await tally.boundingBox();
      if (tallyBox && leaderBox) {
        expect(tallyBox.x + tallyBox.width).toBeLessThanOrEqual(
          leaderBox.x + leaderBox.width + 2,
        );
      }
    }
  });
});
