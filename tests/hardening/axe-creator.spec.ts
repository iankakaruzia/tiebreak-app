// spec: specs/08-hardening.md § 10.2
// seed: tests/seed.spec.ts
// bug: B42

import { expect, test } from "../fixtures";
import { expectNoAxeViolations, knownBug, knownBugTest } from "./helpers";

test.describe("Semantics: creator", () => {
  knownBugTest(
    "Axe scan on creator routes and states (AXE)",
    knownBug(
      "B42: axe color-contrast fails on the settled creator page and the share step",
    ),
    async ({ page, creator, seedPoll }) => {
      test.slow();
      const poll = await seedPoll({
        creatorId: creator.id,
        creatorName: creator.name,
        options: [
          { label: "Tacos", votes: ["Priya", "Ada"], suggestedBy: "Ada" },
          { label: "Ramen", votes: ["Kai"] },
          {
            label: "Just order salads",
            suggestedBy: "Sam",
            suggestionStatus: "pending",
          },
        ],
      });

      await test.step("/dashboard", async () => {
        await page.goto("/dashboard");
        await expect(
          page.getByRole("heading", { name: poll.title }),
        ).toBeVisible();
        await expectNoAxeViolations(page, "/dashboard");
      });

      await test.step("open creator poll page", async () => {
        await page.goto(poll.creatorPath);
        await expect(
          page.getByRole("region", { name: "Suggestion from Sam" }),
        ).toBeVisible();
        await expectNoAxeViolations(page, "open creator poll page");
      });

      await test.step("settled creator poll page", async () => {
        await page.getByRole("button", { name: "End voting" }).click();
        await expect(
          page.getByRole("heading", { level: 1, name: "It’s settled." }),
        ).toBeVisible();
        await expectNoAxeViolations(page, "settled creator poll page");
      });

      await test.step("reopen dialog", async () => {
        await page.getByRole("button", { name: "Reopen voting" }).click();
        await expect(
          page.getByRole("dialog", { name: "Reopen voting?" }),
        ).toBeVisible();
        await expectNoAxeViolations(page, "reopen dialog");
      });

      await test.step("/polls/new", async () => {
        await page.goto("/polls/new");
        await expect(
          page.getByRole("heading", { level: 1, name: "New poll" }),
        ).toBeVisible();
        await expectNoAxeViolations(page, "/polls/new");
      });

      await test.step("share step", async () => {
        await page.getByLabel("What are you deciding?").fill("Axe check");
        await page.getByRole("textbox", { name: "Option 1" }).fill("Alpha");
        await page.getByRole("textbox", { name: "Option 2" }).fill("Beta");
        await page.getByRole("button", { name: "Create poll" }).click();
        await expect(page.getByText("Poll created")).toBeVisible();
        await expectNoAxeViolations(page, "share step");
      });
    },
  );
});
