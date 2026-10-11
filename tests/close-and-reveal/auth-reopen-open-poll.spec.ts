// spec: specs/07-close-and-reveal.md § 6.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { callReopenVoting, isoFuture, parseTrpcError } from "./helpers";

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
    const { message, code } = parseTrpcError(await res.json());
    expect(code).toBe("CONFLICT");
    expect(message).toContain("Poll is already open");

    await page.goto(poll.creatorPath);
    await expect(page.getByText("Voting open")).toBeVisible();
  });
});
