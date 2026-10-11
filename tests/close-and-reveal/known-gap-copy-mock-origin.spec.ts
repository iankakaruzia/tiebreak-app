/// <reference lib="dom" />
// spec: specs/07-close-and-reveal.md § 15.3
// seed: tests/seed.spec.ts
// bug: B11

import { expect, test, updatePollShareUrl } from "../fixtures";

test.describe("Known gaps", () => {
  test.fixme(// B11: Seeded sample polls copy the stored mock address
  "[KNOWN GAP] Seeded sample polls copy the stored mock address", async ({
    page,
    context,
    creator,
    seedPoll,
  }, testInfo) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });
    await updatePollShareUrl(poll.id, `https://tiebreak.test/p/${poll.id}`);

    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(poll.creatorPath);

    const origin = testInfo.project.use.baseURL ?? "http://localhost:3101";
    await page.getByRole("button", { name: "Copy link" }).click();
    const clipboardLink = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(clipboardLink).toBe(new URL(poll.votePath, origin).toString());

    await page.getByRole("button", { name: "Copy result" }).click();
    const clipboardResult = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(clipboardResult).toContain(
      new URL(poll.votePath, origin).toString(),
    );
  });
});
