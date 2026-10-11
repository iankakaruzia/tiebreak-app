// spec: specs/07-close-and-reveal.md § 6.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { callReopenVoting, isoPast } from "./helpers";

test.describe("Authorization", () => {
  test("Server rejects a past closesAt on reopen", async ({
    page,
    creator,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });

    const pastRes = await callReopenVoting(
      page.request,
      baseURL,
      poll.id,
      isoPast(60 * 60_000),
    );

    expect(pastRes.status()).toBeGreaterThanOrEqual(400);
    const pastBody = await pastRes.json();
    const pastMessage =
      pastBody?.error?.message ??
      (Array.isArray(pastBody) ? pastBody[0]?.error?.message : undefined);
    expect(pastMessage).toBeTruthy();

    const nowRes = await callReopenVoting(
      page.request,
      baseURL,
      poll.id,
      isoPast(1),
    );

    expect(nowRes.status()).toBeGreaterThanOrEqual(400);

    await page.goto(poll.creatorPath);
    await expect(
      page.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();
  });
});
