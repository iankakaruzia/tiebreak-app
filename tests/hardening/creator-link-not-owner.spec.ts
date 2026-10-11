// spec: specs/08-hardening.md § 6.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { QUERY_RETRIES_DELAY_ERROR_STATE_MS } from "./helpers";

const UNKNOWN_CREATOR_PATH = "/polls/00000000-0000-0000-0000-000000000000";
const SEEDED_TEXT = [
  "Unowned karaoke shortlist",
  "Bohemian Rhapsody",
  "Dancing Queen",
  "Zephyrine",
];

test.describe("Creator links and closed states", () => {
  test("Creator link to another owner’s or unknown poll shows This poll is missing.", async ({
    page,
    creator: _creator,
    seedPoll,
  }) => {
    test.slow();
    const [title, first, second, voter] = SEEDED_TEXT as [
      string,
      string,
      string,
      string,
    ];
    const poll = await seedPoll({
      creatorId: null,
      title,
      options: [{ label: first, votes: [voter] }, second],
    });

    for (const path of [poll.creatorPath, UNKNOWN_CREATOR_PATH]) {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { level: 1, name: "This poll is missing." }),
      ).toBeVisible({
        timeout: QUERY_RETRIES_DELAY_ERROR_STATE_MS,
      });

      const dom = await page.content();
      for (const text of SEEDED_TEXT) {
        expect(dom, `${text} leaked on ${path}`).not.toContain(text);
      }
    }
  });
});
