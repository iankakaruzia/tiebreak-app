// spec: specs/08-hardening.md § 1.6
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  expectInsideViewportWidth,
  expectNoHorizontalOverflow,
  PHONE_320,
  PHONE_375,
} from "./helpers";

test.describe("Responsive 320: guest and voter routes", () => {
  test("Settled reveal has no horizontal scroll at 320 and 375", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada", "Kai"] },
        { label: "Ramen", votes: ["Noor", "Theo"] },
        { label: "Burgers", votes: ["Lena"] },
      ],
    });

    for (const viewport of [PHONE_320, PHONE_375]) {
      await page.setViewportSize(viewport);
      await page.goto(poll.votePath);
      const winner = page.getByRole("region", { name: "Winning option" });
      await expect(winner).toBeVisible();

      await expectNoHorizontalOverflow(page, `reveal at ${viewport.width}px`);
      await expectInsideViewportWidth(winner, "winner card");
      const results = page.getByRole("region", { name: "Full results" });
      await expectInsideViewportWidth(results, "full results");
      for (const row of await results.getByRole("listitem").all()) {
        await expectInsideViewportWidth(row, "result row");
      }
      for (const backer of ["Priya", "Ada", "Kai", "Noor", "Theo", "Lena"]) {
        await expectInsideViewportWidth(
          page.getByText(backer, { exact: true }),
          `backer ${backer}`,
        );
      }
    }
  });
});
