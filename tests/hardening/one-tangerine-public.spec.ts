// spec: specs/08-hardening.md § 11.5
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import {
  castButton,
  confirmDialog,
  nonDecorativeTangerineFills,
  voteReceipt,
} from "./helpers";

test.describe("Motion and resilience", () => {
  test("One tangerine moment per screen (public screens)", async ({
    page,
    seedPoll,
  }) => {
    test.slow();
    const poll = await seedPoll({
      options: [
        { label: "Tacos", votes: 3 },
        { label: "Ramen", votes: 1 },
      ],
    });

    for (const route of ["/", "/login", "/signup"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const filled = await nonDecorativeTangerineFills(page);
      expect.soft(filled.length, `${route}: ${filled}`).toBeLessThanOrEqual(1);
    }

    await page.goto(poll.votePath);
    await page.getByRole("textbox", { name: "Your name" }).fill("Sam");
    await page.getByRole("radio", { name: "Ramen" }).check();
    await expect(castButton(page)).toBeEnabled();
    await expect.soft
      .poll(() => nonDecorativeTangerineFills(page), { message: "ballot" })
      .toEqual(["Cast my vote for Ramen"]);

    await castButton(page).click();
    await confirmDialog(page)
      .getByRole("button", { name: "Yes, cast it" })
      .click();
    await expect(voteReceipt(page)).toBeVisible();
    expect
      .soft(await nonDecorativeTangerineFills(page), "post-vote race")
      .toEqual(["Leading option"]);
  });
});
