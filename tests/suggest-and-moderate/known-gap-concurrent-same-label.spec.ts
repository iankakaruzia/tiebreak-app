// spec: specs/05-suggest-and-moderate.md § 7.8
// seed: tests/seed.voter.spec.ts
// bug: B33

import { expect, test } from "../fixtures";

test.describe("Decline and undo", () => {
  test.fixme(// B33: Same new label from two voters at once can both land as pending
  "[KNOWN GAP] Same new label at the same instant can both land as pending", async ({
    request,
    seedPoll,
    creator,
    page,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const poll = await seedPoll({
      creatorId: creator.id,
      options: ["Tacos", "Ramen"],
      suggestionsEnabled: true,
    });

    let foundRace = false;

    for (let attempt = 0; attempt < 10 && !foundRace; attempt++) {
      const label = `RaceLabel${attempt}`;

      const [res1, res2] = await Promise.all([
        request.post(`${baseURL}/api/trpc/polls.suggest`, {
          headers: { "Content-Type": "application/json" },
          data: {
            pollId: poll.id,
            label,
            voterName: "Voter A",
            voterAvatar: { seed: "Priya", tint: "f8c9b9" },
            voterToken: `tok-race-a-${attempt}-${poll.id}`,
          },
        }),
        request.post(`${baseURL}/api/trpc/polls.suggest`, {
          headers: { "Content-Type": "application/json" },
          data: {
            pollId: poll.id,
            label,
            voterName: "Voter B",
            voterAvatar: { seed: "Ada", tint: "cbe2d8" },
            voterToken: `tok-race-b-${attempt}-${poll.id}`,
          },
        }),
      ]);

      if (res1.status() === 200 && res2.status() === 200) {
        foundRace = true;
        await page.goto(poll.creatorPath);
        const pendingCards = page.getByRole("region", {
          name: /suggestion from Voter/i,
        });
        const count = await pendingCards.count();
        expect(count).toBeGreaterThanOrEqual(2);
      }
    }

    test.info().annotations.push({
      type: "known-gap",
      description:
        "B33: duplicate detection not race-proof. Race manifested: " +
        foundRace,
    });
  });
});
