// spec: specs/08-hardening.md § 9.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  castButton,
  castVote,
  expectSoundPageStructure,
  MISSING_POLL_HEADING,
  QUERY_RETRIES_DELAY_ERROR_STATE_MS,
  UNKNOWN_POLL_PATH,
} from "./helpers";

test.describe("Semantics and announcements", () => {
  test("Page structure: one main, one h1, ordered headings, lang en", async ({
    page,
    seedPoll,
  }) => {
    test.slow();
    const open = await seedPoll({
      options: [
        { label: "Tacos", votes: 2 },
        { label: "Ramen", votes: 1 },
      ],
    });
    const settled = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });

    for (const route of ["/", "/login", "/signup", "/dashboard?guest=1"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectSoundPageStructure(page, route);
    }

    await page.goto(open.votePath);
    await expect(castButton(page)).toBeVisible();
    await expectSoundPageStructure(page, "open ballot");

    await castVote(page, { name: "Sam", option: "Ramen" });
    await expectSoundPageStructure(page, "post-vote race");

    await page.goto(settled.votePath);
    await expect(
      page.getByRole("region", { name: "Winning option" }),
    ).toBeVisible();
    await expectSoundPageStructure(page, "settled reveal");

    await page.goto(UNKNOWN_POLL_PATH);
    await expect(
      page.getByRole("heading", { name: MISSING_POLL_HEADING }),
    ).toBeVisible({
      timeout: QUERY_RETRIES_DELAY_ERROR_STATE_MS,
    });
    await expectSoundPageStructure(page, "poll 404");
  });
});
