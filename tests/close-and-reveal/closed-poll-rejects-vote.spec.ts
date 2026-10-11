// spec: specs/07-close-and-reveal.md § 4.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { callCastVote } from "./helpers";

test.describe("Closed-poll enforcement (public)", () => {
  test("Server rejects castVote on a settled poll", async ({
    page,
    request,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const poll = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });

    const ramenId = poll.optionIds.Ramen ?? "";

    const res = await callCastVote(request, baseURL, {
      pollId: poll.id,
      optionId: ramenId,
      voterName: "Mo",
      voterAvatar: { seed: "Priya", tint: "cbe2d8" },
      voterToken: `mo-${crypto.randomUUID()}`,
    });

    expect(res.status()).toBe(409);
    const body = await res.json();
    const message =
      body?.error?.message ??
      (Array.isArray(body) ? body[0]?.error?.message : undefined);
    expect(message).toContain("Poll is closed");

    await page.goto(poll.votePath);
    await expect(page.getByText(/3 votes in/)).toBeVisible();
    await expect(page.getByText("Mo")).toHaveCount(0);
  });
});
