// spec: specs/07-close-and-reveal.md § 6.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { callReopenVoting, isoFuture } from "./helpers";

test.describe("Authorization", () => {
  test("Reopening an already open poll is a CONFLICT", async ({
    page,
    creator,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const poll = await seedPoll({
      creatorId: creator.id,
      title: "Pizza night: what are we ordering?",
      options: [
        {
          label: "Detroit-style",
          votes: ["Priya", "Ada", "Kai"],
          suggestedBy: "Priya",
        },
        { label: "Pepperoni", votes: ["Noor", "Theo"] },
        { label: "Margherita", votes: ["Lena"] },
      ],
    });

    const res = await callReopenVoting(
      page.request,
      baseURL,
      poll.id,
      isoFuture(2 * 24 * 60 * 60_000),
    );

    expect(res.status()).toBe(409);
    const body = await res.json();
    const message =
      body?.error?.message ??
      (Array.isArray(body) ? body[0]?.error?.message : undefined);
    expect(message).toContain("Poll is already open");

    await page.goto(poll.creatorPath);
    await expect(page.getByText("Voting open")).toBeVisible();
  });
});
