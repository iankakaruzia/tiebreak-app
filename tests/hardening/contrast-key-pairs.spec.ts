// spec: specs/08-hardening.md § 9.6
// seed: tests/seed.voter.spec.ts
// bug: B42

import { expect, test } from "../fixtures";
import {
  castButton,
  castVote,
  knownBug,
  knownBugTest,
  lowContrastText,
  tangerineColours,
  tokenColour,
} from "./helpers";

test.describe("Semantics and announcements", () => {
  knownBugTest(
    "Contrast on tangerine leader card and teal selected options",
    knownBug(
      "B42: small cream-bright text on the voter leader card sits on bare tangerine at 3.57:1",
    ),
    async ({ page, seedPoll }) => {
      test.slow();
      const selection = await seedPoll({ options: ["Tacos", "Ramen"] });
      await page.goto(selection.votePath);
      await expect(castButton(page)).toBeVisible();
      await page.getByRole("radio", { name: "Ramen" }).check();
      const selectedRow = page
        .getByRole("group", { name: "Pick one" })
        .locator("label")
        .filter({ hasText: "Ramen" });
      await expect(selectedRow).toHaveCSS(
        "background-color",
        tokenColour("teal"),
      );
      expect
        .soft(await lowContrastText(selectedRow), "teal selected option")
        .toEqual([]);

      const race = await seedPoll({
        options: [
          { label: "Tacos", votes: 3, suggestedBy: "Ada" },
          { label: "Ramen", votes: 1 },
        ],
      });
      await page.goto(race.votePath);
      await castVote(page, { name: "Sam", option: "Ramen" });
      const leaderCard = page.getByRole("region", { name: "Leading option" });
      expect(tangerineColours()).toContain(
        await leaderCard.evaluate(
          (card) => getComputedStyle(card).backgroundColor,
        ),
      );
      expect
        .soft(await lowContrastText(leaderCard), "tangerine leader card")
        .toEqual([]);
    },
  );
});
