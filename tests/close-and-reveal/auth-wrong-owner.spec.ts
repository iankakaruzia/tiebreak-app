// spec: specs/07-close-and-reveal.md § 6.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { callEndVoting, callReopenVoting, isoFuture } from "./helpers";

test.describe("Authorization", () => {
  test("Another creator or an unowned poll yields NOT_FOUND", async ({
    page,
    creator: _creator,
    otherCreator,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const unownedOpenPoll = await seedPoll({
      creatorId: null,
      options: [{ label: "Tacos", votes: ["Priya"] }, "Ramen"],
    });

    const otherCreatorOpenPoll = await seedPoll({
      creatorId: otherCreator.id,
      options: [{ label: "Tacos", votes: ["Priya"] }, "Ramen"],
    });

    const unownedSettledPoll = await seedPoll({
      creatorId: null,
      state: "settled",
      options: [{ label: "Tacos", votes: ["Priya"] }, "Ramen"],
    });

    const endUnowned = await callEndVoting(
      page.request,
      baseURL,
      unownedOpenPoll.id,
    );
    expect(endUnowned.status()).toBe(404);

    const endOther = await callEndVoting(
      page.request,
      baseURL,
      otherCreatorOpenPoll.id,
    );
    expect(endOther.status()).toBe(404);

    const reopenUnowned = await callReopenVoting(
      page.request,
      baseURL,
      unownedSettledPoll.id,
      isoFuture(2 * 24 * 60 * 60_000),
    );
    expect(reopenUnowned.status()).toBe(404);

    await page.goto(unownedOpenPoll.votePath);
    await expect(
      page.getByRole("button", { name: /cast my vote/i }),
    ).toBeVisible();

    await page.goto(otherCreatorOpenPoll.votePath);
    await expect(
      page.getByRole("button", { name: /cast my vote/i }),
    ).toBeVisible();
  });
});
