// spec: specs/07-close-and-reveal.md § 5.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Closed-poll enforcement (creator)", () => {
  test("Approving a pending suggestion after close is refused", async ({
    page,
    context,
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
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    const saladsId = poll.optionIds["Just order salads"];

    await page.goto(poll.creatorPath);
    await expect(page.getByRole("button", { name: /add it/i })).toBeVisible();

    const tab2 = await context.newPage();
    await tab2.goto(poll.creatorPath);
    await tab2.getByRole("button", { name: "End voting" }).click();
    await expect(
      tab2.getByRole("heading", { name: "It’s settled.", level: 1 }),
    ).toBeVisible();

    const approveFromStaleTab = page.waitForResponse((res) =>
      res.url().includes("/api/trpc/polls.moderateSuggestion"),
    );
    await page.getByRole("button", { name: /add it/i }).click();
    const staleApprove = await approveFromStaleTab;
    expect(staleApprove.status()).toBe(409);
    const staleBody = await staleApprove.json();
    const staleMessage =
      staleBody?.error?.message ??
      (Array.isArray(staleBody) ? staleBody[0]?.error?.message : undefined);
    expect(staleMessage).toContain("Voting has closed.");

    const res = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: saladsId, action: "approve" },
      },
    );
    expect(res.status()).toBe(409);
    const body = await res.json();
    const message =
      body?.error?.message ??
      (Array.isArray(body) ? body[0]?.error?.message : undefined);
    expect(message).toContain("Voting has closed.");

    await tab2.reload();
    await expect(tab2.getByText("Just order salads")).toHaveCount(0);
    await expect(tab2.getByText(/6 votes in/)).toBeVisible();
  });
});
