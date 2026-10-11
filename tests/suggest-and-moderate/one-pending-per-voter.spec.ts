// spec: specs/05-suggest-and-moderate.md § 4.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggestion rules", () => {
  test("Only one pending suggestion per voter", async ({
    page,
    request,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const poll = await seedPoll({ suggestionsEnabled: true });

    await page.goto(poll.votePath);

    await page.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("textbox", { name: "Your idea" }).fill("Hawaiian");
    await dialog.getByRole("button", { name: "Send suggestion" }).click();
    await expect(dialog).toHaveCount(0);

    await expect(
      page.getByRole("button", { name: "Suggest something else" }),
    ).toHaveCount(0);

    const voterToken = await page.evaluate(
      (pollId) => localStorage.getItem(`tiebreak:voter:${pollId}`),
      poll.id,
    );
    expect(voterToken).toBeTruthy();

    const res = await request.post(`${baseURL}/api/trpc/polls.suggest`, {
      headers: { "Content-Type": "application/json" },
      data: {
        pollId: poll.id,
        label: "Another",
        voterName: "Riley",
        voterAvatar: { seed: "Priya", tint: "f8c9b9" },
        voterToken,
      },
    });

    expect(res.status()).toBe(409);
    const body = await res.json();
    const errorMessage =
      body?.error?.message ??
      (Array.isArray(body) ? body[0]?.error?.message : undefined);
    const errorCode =
      body?.error?.data?.code ??
      (Array.isArray(body) ? body[0]?.error?.data?.code : undefined);
    expect(errorCode).toBe("CONFLICT");
    expect(errorMessage).toContain("You already have a suggestion waiting.");
  });
});
