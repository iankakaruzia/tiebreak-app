import { AGENT_HOLDS_SEED_PAUSED_TIMEOUT_MS, expect, test } from "./fixtures";

test.describe("Voter", () => {
  test("seed", async ({ page, seedPoll }) => {
    test.setTimeout(AGENT_HOLDS_SEED_PAUSED_TIMEOUT_MS);

    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await page.goto(poll.votePath);
    await expect(page.getByRole("heading", { name: poll.title })).toBeVisible();
  });
});
