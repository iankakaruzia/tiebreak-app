// spec: specs/07-close-and-reveal.md § 11.5
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Reopen", () => {
  test("Reopened poll: public page and dashboard", async ({
    page,
    browser,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      state: "settled",
      options: [
        { label: "Detroit-style", votes: ["Priya", "Ada", "Kai"] },
        { label: "Pepperoni", votes: ["Noor", "Theo"] },
        { label: "Margherita", votes: ["Lena"] },
      ],
    });

    await page.goto(poll.creatorPath);
    await page.getByRole("button", { name: "Reopen voting" }).click();
    const dialog = page.getByRole("dialog", { name: "Reopen voting?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Reopen voting" }).click();
    await expect(page.getByText("Voting open")).toBeVisible();

    const freshContext = await browser.newContext();
    try {
      const freshPage = await freshContext.newPage();
      await freshPage.goto(poll.votePath);

      await expect(
        freshPage.getByRole("textbox", { name: "Your name" }),
      ).toBeVisible();
      await expect(
        freshPage.getByRole("button", { name: /cast my vote/i }),
      ).toBeVisible();
      await expect(freshPage.getByText(/voting open/i)).toBeVisible();
    } finally {
      await freshContext.close();
    }

    const noorVoter = poll.voters.find((v) => v.name === "Noor");
    expect(noorVoter).toBeDefined();

    const noorContext = await browser.newContext();
    try {
      await noorContext.addInitScript(
        ([key, value]) => localStorage.setItem(key, value),
        [`tiebreak:voter:${poll.id}`, noorVoter?.token ?? ""] as const,
      );
      const noorPage = await noorContext.newPage();
      await noorPage.goto(poll.votePath);

      await expect(noorPage.getByText(/your vote/i)).toBeVisible();
      const noorText = await noorPage.locator("body").innerText();
      expect(noorText).not.toContain("Priya");
      expect(noorText).not.toContain("Ada");
    } finally {
      await noorContext.close();
    }

    await page.goto("/dashboard");
    await expect(page.getByText("1 open · 0 settled")).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Needs you" })
        .getByRole("heading", { name: poll.title }),
    ).toBeVisible();

    const yanContext = await browser.newContext();
    try {
      const yanPage = await yanContext.newPage();
      await yanPage.goto(poll.votePath);

      await yanPage.getByRole("textbox", { name: "Your name" }).fill("Yan");
      await yanPage
        .getByRole("group", { name: "Pick one" })
        .getByRole("radio", { name: "Margherita" })
        .check();
      await yanPage.getByRole("button", { name: /cast my vote/i }).click();
      const confirmDialog = yanPage.getByRole("dialog", {
        name: /lock in your vote/i,
      });
      await expect(confirmDialog).toBeVisible();
      await confirmDialog.getByRole("button", { name: "Yes, cast it" }).click();

      await expect(yanPage.getByText(/vote counted, Yan/i)).toBeVisible();
    } finally {
      await yanContext.close();
    }

    await page.clock.install();
    await page.goto(poll.creatorPath);
    await page.clock.runFor(5000);
    await expect(page.getByText(/7 votes in/)).toBeVisible({ timeout: 10_000 });
  });
});
