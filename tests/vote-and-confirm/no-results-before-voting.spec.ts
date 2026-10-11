// spec: specs/04-vote-and-confirm.md § 1.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("First view", () => {
  test("No vote counts or results before voting", async ({
    page,
    seedPoll,
    request,
  }) => {
    // 1. Fixture: default open poll. Open votePath as a fresh voter and read the page text.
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

    // expect: No percentages, '7 votes', 'Live', 'TIED FOR THE LEAD', 'Your vote' or voter names appear
    const pageText = await page.locator("body").innerText();
    expect(pageText).not.toMatch(/\d+%/);
    expect(pageText).not.toContain("7 votes");
    expect(pageText).not.toContain("Live");
    expect(pageText).not.toMatch(/TIED FOR THE LEAD/i);
    expect(pageText).not.toContain("Your vote");
    // Voter names should not be shown (Priya, Ada, Kai, Noor are seeded voters)
    expect(pageText).not.toContain("Priya");
    expect(pageText).not.toContain("Ada");
    expect(pageText).not.toContain("Noor");

    // 2. GET /api/trpc/polls.getVotePage with a never-used token.
    const _baseURL = page.url().replace(/\/p\/.*$/, "");
    const freshToken = "never-used-fresh-token-abc123";
    const input = JSON.stringify({ pollId: poll.id, voterToken: freshToken });
    const res = await request.get(
      `/api/trpc/polls.getVotePage?input=${encodeURIComponent(input)}`,
    );
    expect(res.ok()).toBe(true);

    const json = await res.json();
    const data = Array.isArray(json)
      ? json[0]?.result?.data
      : json?.result?.data;

    // expect: Response data has alreadyVoted:false, race:null, reveal:null, me:null, mySuggestion:null
    expect(data?.alreadyVoted).toBe(false);
    expect(data?.race).toBeNull();
    expect(data?.reveal).toBeNull();
    expect(data?.me).toBeNull();
    expect(data?.mySuggestion).toBeNull();

    // expect: poll.options contains only id, label, displayOrder (no vote counts)
    const pollOptions = data?.poll?.options ?? [];
    expect(pollOptions.length).toBeGreaterThan(0);
    for (const opt of pollOptions) {
      expect(opt).toHaveProperty("id");
      expect(opt).toHaveProperty("label");
      expect(opt).toHaveProperty("displayOrder");
      expect(opt).not.toHaveProperty("voteCount");
      expect(opt).not.toHaveProperty("votes");
      expect(opt).not.toHaveProperty("count");
    }
  });
});
