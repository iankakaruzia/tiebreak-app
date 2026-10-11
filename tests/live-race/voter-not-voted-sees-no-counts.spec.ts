// spec: specs/06-live-race.md § 7.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Voter view", () => {
  test("A voter who has not voted gets the ballot and no counts", async ({
    page,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3, suggestedBy: "Priya" },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    const responsePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/trpc/polls.getVotePage") &&
        res.status() === 200,
    );

    await page.goto(poll.votePath);
    const response = await responsePromise;

    await expect(
      page.getByRole("radio", { name: "Detroit-style" }),
    ).toBeVisible();
    await expect(page.getByRole("radio", { name: "Pepperoni" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Margherita" })).toBeVisible();

    await expect(
      page.getByRole("button", { name: /cast my vote/i }),
    ).toBeDisabled();

    const json = await response.json();
    const data = Array.isArray(json)
      ? json[0]?.result?.data
      : json?.result?.data;

    expect(data?.race).toBeNull();
    expect(data?.reveal).toBeNull();
    expect(data?.alreadyVoted).toBe(false);

    const pageText = await page.locator("body").innerText();
    expect(pageText).not.toMatch(/In the lead/i);
    expect(pageText).not.toContain("votes in");
    expect(pageText).not.toMatch(/\d+%/);
    expect(pageText).not.toMatch(/Live ·/i);

    await page.getByRole("radio", { name: "Pepperoni" }).check();

    const pageTextAfterSelect = await page.locator("body").innerText();
    expect(pageTextAfterSelect).not.toMatch(/\d+%/);
    expect(pageTextAfterSelect).not.toContain("votes in");

    await page.clock.install();
    let pollingCallCount = 0;
    page.on("request", (req) => {
      if (req.url().includes("/api/trpc/polls.getVotePage")) {
        pollingCallCount++;
      }
    });
    await page.clock.runFor(15000);
    expect(pollingCallCount).toBe(0);
  });
});
