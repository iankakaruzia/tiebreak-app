// spec: specs/06-live-race.md § 7.4
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { getVoterToken } from "./helpers";

test.describe("Voter view", () => {
  test("Voter note keeps attribution hidden and Copy link nudges the page URL", async ({
    page,
    baseURL,
    seedPoll,
    asVoter,
  }) => {
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);

    const poll = await seedPoll({
      title: "Pizza night: what are we ordering?",
      creatorName: "Morgan",
      options: [
        { label: "Detroit-style", votes: 3 },
        { label: "Pepperoni", votes: 2 },
        { label: "Margherita", votes: 1 },
      ],
    });

    await asVoter(poll.id, getVoterToken(poll, 0));
    await page.goto(poll.votePath);
    const voteUrl = new URL(poll.votePath, baseURL);

    await expect(
      page.getByText(
        "Who backed what stays hidden until voting closes. Then the whole board opens up.",
      ),
    ).toBeVisible();

    const pageText = await page.locator("body").innerText();
    expect(pageText).not.toContain("Ada");
    expect(pageText).not.toContain("Kai");
    expect(pageText).not.toContain("Noor");
    expect(pageText).not.toContain("Theo");
    expect(pageText).not.toContain("Lena");

    await page.getByRole("button", { name: /copy link/i }).click();

    const clipboardText = await page.evaluate(() =>
      navigator.clipboard.readText(),
    );
    expect(clipboardText).toBe(voteUrl.toString());

    await expect(
      page.getByRole("status").getByText("Link copied"),
    ).toBeVisible();

    const announcer = page.locator("p[aria-live='polite']");
    await expect(announcer).toHaveCount(1);
    const announcerText = await announcer.textContent();
    expect(announcerText).not.toContain("Link copied");
  });
});
