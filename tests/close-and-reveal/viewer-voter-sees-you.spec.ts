// spec: specs/07-close-and-reveal.md § 9.1
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Viewer context", () => {
  test("A voter sees themselves as 'You' in the backers", async ({
    page,
    seedPoll,
    asVoter,
  }) => {
    const poll = await seedPoll({
      state: "settled",
      options: [
        { label: "Tacos", votes: ["Priya", "Ada", "Kai"] },
        { label: "Ramen", votes: ["Noor", "Theo"] },
        { label: "Burgers", votes: ["Lena"] },
      ],
    });

    const noorVoter = poll.voters.find((v) => v.name === "Noor");
    expect(noorVoter).toBeDefined();
    await asVoter(poll.id, noorVoter?.token ?? "");

    await page.goto(poll.votePath);

    const fullResults = page.getByRole("region", { name: "Full results" });
    await expect(fullResults.getByText("You", { exact: true })).toBeVisible();
    await expect(fullResults.getByText("Theo")).toBeVisible();
    await expect(page.getByText("Noor")).toHaveCount(0);

    await expect(page.getByText("You didn\u2019t vote this time.")).toHaveCount(
      0,
    );

    await expect(page.getByText("Priya")).toBeVisible();
    await expect(page.getByText("Ada")).toBeVisible();
    await expect(page.getByText("Kai")).toBeVisible();
    await expect(page.getByText("Lena")).toBeVisible();
  });
});
