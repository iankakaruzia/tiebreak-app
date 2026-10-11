// spec: specs/07-close-and-reveal.md § 7.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { SETTLED_HEADING } from "./helpers";

test.describe("Winner reveal", () => {
  test("Attribution appears only after settle", async ({
    page,
    creator,
    seedPoll,
    asVoter,
  }) => {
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

    const priya = poll.voters.find((voter) => voter.name === "Priya");
    expect(priya).toBeDefined();
    await asVoter(poll.id, priya?.token ?? "");

    const openVotePageRes = page.waitForResponse(
      (res) =>
        res.url().includes("/api/trpc/polls.getVotePage") &&
        res.status() === 200,
    );
    await page.goto(poll.votePath);
    const openVotePageResponse = await openVotePageRes;
    const openVoteJson = await openVotePageResponse.json();
    const openVoteData = Array.isArray(openVoteJson)
      ? openVoteJson[0]?.result?.data
      : openVoteJson?.result?.data;
    const openVoteSurface = JSON.stringify({
      race: openVoteData?.race,
      reveal: openVoteData?.reveal,
    });
    expect(openVoteSurface).not.toContain("Noor");
    expect(openVoteSurface).not.toContain("Theo");
    expect(openVoteSurface).not.toContain("Lena");

    await expect(
      page.getByText(
        "Who backed what stays hidden until voting closes. Then the whole board opens up.",
      ),
    ).toBeVisible();
    const openPageText = await page.locator("body").innerText();
    expect(openPageText).not.toContain("Noor");
    expect(openPageText).not.toContain("Theo");
    expect(openPageText).not.toContain("Lena");

    const creatorOpenRes = page.waitForResponse(
      (res) =>
        res.url().includes("/api/trpc/polls.getCreatorPoll") &&
        res.status() === 200,
    );
    await page.goto(poll.creatorPath);
    const creatorOpenJson = await (await creatorOpenRes).json();
    const creatorOpenData = Array.isArray(creatorOpenJson)
      ? creatorOpenJson[0]?.result?.data
      : creatorOpenJson?.result?.data;
    const creatorOpenSurface = JSON.stringify({
      race: creatorOpenData?.race,
      reveal: creatorOpenData?.reveal,
    });
    expect(creatorOpenSurface).not.toContain("Noor");
    expect(creatorOpenSurface).not.toContain("Theo");
    expect(creatorOpenSurface).not.toContain("Lena");

    await page.getByRole("button", { name: "End voting" }).click();
    await expect(
      page.getByRole("heading", { name: SETTLED_HEADING, level: 1 }),
    ).toBeVisible();

    const settledVotePageRes = page.waitForResponse(
      (res) =>
        res.url().includes("/api/trpc/polls.getVotePage") &&
        res.status() === 200,
    );
    await page.goto(poll.votePath);
    await settledVotePageRes;
    await expect(
      page.getByRole("heading", { name: SETTLED_HEADING, level: 1 }),
    ).toBeVisible();

    const settledPageText = await page.locator("body").innerText();
    expect(settledPageText).toContain("Priya");
    expect(settledPageText).toContain("Ada");
    expect(settledPageText).toContain("Kai");
    expect(settledPageText).toContain("Noor");
    expect(settledPageText).toContain("Theo");
    expect(settledPageText).toContain("Lena");
  });
});
