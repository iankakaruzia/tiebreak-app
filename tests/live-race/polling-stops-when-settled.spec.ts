// spec: specs/06-live-race.md § 8.5
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { getVoterToken } from "./helpers";

test.describe("Live updates and announcements", () => {
  test("Polling stops once the poll settles", async ({
    page,
    browser,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 3 },
        { label: "Ramen", votes: 1 },
      ],
      closesInMs: 6000,
    });

    let creatorPollRequestCount = 0;
    page.on("request", (req) => {
      if (req.url().includes("/api/trpc/polls.getCreatorPoll")) {
        creatorPollRequestCount++;
      }
    });

    await page.clock.install();
    await page.goto(poll.creatorPath);

    const countBefore = creatorPollRequestCount;
    await page.clock.runFor(5000);
    expect(creatorPollRequestCount).toBeGreaterThan(countBefore);

    await page.waitForTimeout(8000);

    await page.clock.runFor(5000);

    await expect(page.getByText(/In the lead|Tied for the lead/)).toHaveCount(
      0,
      { timeout: 15000 },
    );
    await expect(page.getByText("Live — updates as votes land")).toHaveCount(0);

    const countAfterSettle = creatorPollRequestCount;

    for (let i = 0; i < 6; i++) {
      await page.clock.runFor(5000);
    }

    expect(creatorPollRequestCount).toBe(countAfterSettle);

    const poll2 = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: 3 },
        { label: "Ramen", votes: 1 },
      ],
      closesInMs: 6000,
    });

    let votePageRequestCount = 0;

    const voterContext = await browser.newContext();
    try {
      const voterPage = await voterContext.newPage();
      voterPage.on("request", (req) => {
        if (req.url().includes("/api/trpc/polls.getVotePage")) {
          votePageRequestCount++;
        }
      });

      const voterToken = getVoterToken(poll2, 0);
      await voterContext.addInitScript(
        ([key, value]) => localStorage.setItem(key, value),
        [`tiebreak:voter:${poll2.id}`, voterToken] as const,
      );

      await voterPage.clock.install();
      await voterPage.goto(poll2.votePath);

      const voterCountBefore = votePageRequestCount;
      const firstVotePoll = voterPage.waitForRequest((r) =>
        r.url().includes("polls.getVotePage"),
      );
      await voterPage.clock.runFor(5000);
      await firstVotePoll;
      expect(votePageRequestCount).toBeGreaterThan(voterCountBefore);

      await voterPage.waitForTimeout(8000);
      await voterPage.clock.runFor(5000);

      await expect(
        voterPage.getByText("Live — updates as votes land"),
      ).toHaveCount(0, { timeout: 15000 });

      const voterCountAfterSettle = votePageRequestCount;

      for (let i = 0; i < 6; i++) {
        await voterPage.clock.runFor(5000);
      }
      expect(votePageRequestCount).toBe(voterCountAfterSettle);
    } finally {
      await voterContext.close();
    }
  });
});
