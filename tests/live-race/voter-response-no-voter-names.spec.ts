// spec: specs/06-live-race.md § 7.6
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Voter view", () => {
  test("getVotePage response for a voter has counts but no other voters' names", async ({
    page,
    seedPoll,
    asVoter,
  }) => {
    const poll = await seedPoll({
      title: "Dinner choice",
      options: [
        { label: "Tacos", votes: ["Ada", "Kai"] },
        { label: "Ramen", votes: ["Noor"] },
      ],
    });

    const adaToken = poll.voters.find((v) => v.name === "Ada")?.token;
    expect(adaToken).toBeDefined();

    await asVoter(poll.id, adaToken ?? "");

    const responsePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/trpc/polls.getVotePage") &&
        res.status() === 200,
    );

    await page.goto(poll.votePath);
    const response = await responsePromise;

    const json = await response.json();
    const data = Array.isArray(json)
      ? json[0]?.result?.data
      : json?.result?.data;

    expect(data?.race).not.toBeNull();
    expect(data?.reveal).toBeNull();

    const responseStr = JSON.stringify(data);

    expect(responseStr).not.toContain("Kai");
    expect(responseStr).not.toContain("Noor");
    expect(responseStr).not.toContain("e2e-voter-");

    expect(responseStr).not.toContain("voterToken");
    expect(responseStr).not.toContain("voterName");

    const meStr = JSON.stringify(data?.me);
    expect(meStr).toContain("Ada");

    const withoutViewerIdentity = JSON.stringify({
      ...data,
      me: undefined,
      poll: { ...data?.poll, creatorAvatar: undefined },
    });
    expect(withoutViewerIdentity).not.toContain("Ada");

    const pageText = await page.locator("body").innerText();
    expect(pageText).not.toContain("Kai");
    expect(pageText).not.toContain("Noor");
  });
});
