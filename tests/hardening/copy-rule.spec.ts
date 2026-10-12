// spec: specs/08-hardening.md § 11.6
// seed: tests/seed.voter.spec.ts

import type { Page } from "@playwright/test";
import { expect, test } from "../fixtures";
import {
  castButton,
  castVote,
  MISSING_POLL_HEADING,
  QUERY_RETRIES_DELAY_ERROR_STATE_MS,
  UNKNOWN_POLL_PATH,
} from "./helpers";

const FORBIDDEN_COPY = /write-in|user-submitted/i;

async function expectCopyRule(page: Page, where: string) {
  const copy = await page.evaluate(() =>
    [
      document.body.innerText,
      ...[...document.querySelectorAll("[aria-label]")].map(
        (element) => element.getAttribute("aria-label") ?? "",
      ),
    ].join("\n"),
  );
  expect.soft(copy, `forbidden copy on ${where}`).not.toMatch(FORBIDDEN_COPY);
}

test.describe("Motion and resilience", () => {
  test("Copy rule: no write-in or user-submitted anywhere", async ({
    page,
    seedPoll,
  }) => {
    test.slow();
    const options = [
      { label: "Tacos", votes: ["Priya", "Kai"], suggestedBy: "Ada" },
      { label: "Ramen", votes: ["Noor"] },
    ];
    const open = await seedPoll({ options });
    const settled = await seedPoll({ state: "settled", options });

    for (const route of ["/", "/login", "/signup", "/dashboard?guest=1"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectCopyRule(page, route);
    }

    await page.goto(open.votePath);
    await expect(castButton(page)).toBeVisible();
    await expectCopyRule(page, "ballot");

    await castVote(page, { name: "Sam", option: "Ramen" });
    await expect(page.getByText("Suggested by Ada")).toBeVisible();
    await expectCopyRule(page, "race");

    await page.goto(settled.votePath);
    await expect(page.getByText("Suggested by Ada")).toBeVisible();
    await expectCopyRule(page, "settled reveal");

    await page.goto(UNKNOWN_POLL_PATH);
    await expect(
      page.getByRole("heading", { name: MISSING_POLL_HEADING }),
    ).toBeVisible({
      timeout: QUERY_RETRIES_DELAY_ERROR_STATE_MS,
    });
    await expectCopyRule(page, "poll 404");
  });
});
