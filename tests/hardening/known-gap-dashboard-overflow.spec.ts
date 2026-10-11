// spec: specs/08-hardening.md § 14.2
// seed: tests/seed.spec.ts
// bug: B20

import { expect, test } from "../fixtures";
import {
  expectInsideViewportWidth,
  expectNoHorizontalOverflow,
  knownBug,
  PHONE_320,
} from "./helpers";

test.describe("Known gaps", () => {
  test("[KNOWN GAP] Populated dashboard overflows horizontally at 320px", async ({
    page,
    creator,
    seedPoll,
  }) => {
    knownBug(
      "B20: the header row (wordmark, New poll, account name) does not shrink or wrap; scrollWidth is 459px with 'Casey Tester'",
    );

    await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [{ label: "Tacos", votes: 2 }, "Ramen"],
    });
    await page.setViewportSize(PHONE_320);
    await page.goto("/dashboard");
    const banner = page.getByRole("banner");
    const account = banner.getByRole("button", { name: creator.name });
    await expect(account).toBeVisible();

    await expectNoHorizontalOverflow(page, "/dashboard");
    await expectInsideViewportWidth(account, "account button");
    await expectInsideViewportWidth(
      banner.getByRole("link", { name: "New poll" }),
      "New poll",
    );
  });
});
