// spec: specs/07-close-and-reveal.md § 9.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Viewer context", () => {
  test("Voter's own token does not leak names on an open poll", async ({
    page,
    seedPoll,
    asVoter,
  }) => {
    const poll = await seedPoll({
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai", "Noor"] },
      ],
    });

    const priyaVoter = poll.voters.find((v) => v.name === "Priya");
    expect(priyaVoter).toBeDefined();
    await asVoter(poll.id, priyaVoter?.token ?? "");

    const responsePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/trpc/polls.getVotePage") &&
        res.status() === 200,
    );

    await page.goto(poll.votePath);
    const response = await responsePromise;

    await expect(page.getByText(/your vote/i)).toBeVisible();
    await expect(
      page.getByText(/who backed what stays hidden until voting closes/i),
    ).toBeVisible();

    const pageText = await page.locator("body").innerText();
    expect(pageText).not.toContain("Ada");
    expect(pageText).not.toContain("Kai");
    expect(pageText).not.toContain("Noor");

    const json = await response.json();
    const data = Array.isArray(json)
      ? json[0]?.result?.data
      : json?.result?.data;
    const leakSurface = JSON.stringify({
      race: data?.race,
      reveal: data?.reveal,
    });
    expect(leakSurface).not.toContain("Ada");
    expect(leakSurface).not.toContain("Kai");
    expect(leakSurface).not.toContain("Noor");
    expect(leakSurface).not.toContain("voterName");
  });
});
