// spec: specs/05-suggest-and-moderate.md § 1.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggest entry point", () => {
  test("Trigger is absent when suggestions are disabled", async ({
    page,
    request,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const poll = await seedPoll({ suggestionsEnabled: false });

    await page.goto(poll.votePath);

    await expect(
      page.getByRole("button", { name: /cast my vote/i }),
    ).toBeVisible();

    await expect(
      page.getByRole("button", { name: "Suggest something else" }),
    ).toHaveCount(0);
    await expect(page.getByText("Suggest something else")).toHaveCount(0);

    const res = await request.post(`${baseURL}/api/trpc/polls.suggest`, {
      headers: { "Content-Type": "application/json" },
      data: {
        pollId: poll.id,
        label: "Nachos",
        voterName: "Riley",
        voterAvatar: { seed: "riley", tint: "f8c9b9" },
        voterToken: "tok-1",
      },
    });

    expect(res.status()).toBe(403);
    const body = await res.json();
    const errorMessage =
      body?.error?.message ??
      (Array.isArray(body) ? body[0]?.error?.message : undefined);
    const errorCode =
      body?.error?.data?.code ??
      (Array.isArray(body) ? body[0]?.error?.data?.code : undefined);
    expect(errorCode).toBe("FORBIDDEN");
    expect(errorMessage).toContain("Suggestions are off for this poll.");

    await page.reload();
    await expect(
      page.getByRole("button", { name: "Suggest something else" }),
    ).toHaveCount(0);
    await expect(page.getByText("Nachos")).toHaveCount(0);
  });
});
