import { AGENT_HOLDS_SEED_PAUSED_TIMEOUT_MS, expect, test } from "./fixtures";

test.describe("Creator", () => {
  test("seed", async ({ page, creator, seedPoll }) => {
    test.setTimeout(AGENT_HOLDS_SEED_PAUSED_TIMEOUT_MS);

    await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      title: "Pizza night: what are we ordering?",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
        {
          label: "Just order salads",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
      ],
    });

    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: `${creator.name}'s polls` }),
    ).toBeVisible();
  });
});
