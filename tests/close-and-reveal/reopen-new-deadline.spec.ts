// spec: specs/07-close-and-reveal.md § 11.7
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

function datetimeLocalFromDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

test.describe("Reopen", () => {
  test("Reopened poll carries the new deadline and re-enters auto-close later", async ({
    page,
    browser,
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

    await page.goto(poll.creatorPath);
    await page.getByRole("button", { name: "Reopen voting" }).click();

    const dialog = page.getByRole("dialog", { name: "Reopen voting?" });
    await expect(dialog).toBeVisible();

    const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60_000);
    const threeDaysLocal = datetimeLocalFromDate(threeDaysFromNow);
    const field = dialog.locator("#reopen-closes-at");
    await field.fill(threeDaysLocal);

    await dialog.getByRole("button", { name: "Reopen voting" }).click();

    await expect(page.getByText("Voting open")).toBeVisible();
    await expect(page.getByText(/closes/i)).toBeVisible();
    await expect(page.getByText(/closes tomorrow/i)).toHaveCount(0);

    const publicContext = await browser.newContext();
    try {
      const publicPage = await publicContext.newPage();
      await publicPage.goto(poll.votePath);

      await expect(publicPage.getByText(/voting open/i)).toBeVisible();
      await expect(publicPage.getByText(/closes/i)).toBeVisible();

      const votePageRes = await publicContext.request.get(
        `${baseURL}/api/trpc/polls.getVotePage?input=${encodeURIComponent(JSON.stringify({ pollId: poll.id, voterToken: "anon-verify" }))}`,
      );
      const data = await votePageRes.json();
      const pollData = Array.isArray(data)
        ? data[0]?.result?.data?.poll
        : data?.result?.data?.poll;
      expect(pollData?.status).toBe("open");
      expect(
        Math.abs(
          new Date(pollData?.closesAt).getTime() - threeDaysFromNow.getTime(),
        ),
      ).toBeLessThan(2 * 60_000);
    } finally {
      await publicContext.close();
    }
  });
});
