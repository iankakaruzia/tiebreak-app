// spec: specs/02-dashboard.md § 4.7 [KNOWN GAP B3]
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;

test.describe("Navigation", () => {
  test.fixme("[KNOWN GAP B3] Featured Copy link button is permanently disabled", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Fixture: creator owns 1 open poll.
    await seedPoll({ creatorId: creator.id, closesInMs: HOUR });

    await page.goto("/dashboard");

    const copyLinkButton = page
      .getByRole("region", { name: "Needs you" })
      .getByRole("button", { name: "Copy link" });

    // SPEC: the button is enabled; clicking copies the poll share URL (/p/<id>)
    // and a status message announces 'Link copied'.
    await expect(copyLinkButton).toBeEnabled();
    await copyLinkButton.click();
    await expect(page.getByText("Link copied")).toBeVisible();

    // TODAY: the button 'Copy link' is disabled, nothing is copied and no 'Link copied' status appears.
    // When this fixme is removed the above expectations should pass.
  });
});
