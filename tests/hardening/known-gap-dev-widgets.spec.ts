// spec: specs/08-hardening.md § 14.11
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";
import { knownBug, knownBugTest } from "./helpers";

test.describe("Known gaps", () => {
  knownBugTest(
    "[KNOWN GAP] Dev-tool widgets present in the page",
    knownBug(
      "Dev server only: the React Query and Next.js dev-tool buttons and the route announcer are in the page; this passes on a production build",
    ),
    async ({ page, creator }) => {
      await page.goto("/dashboard");
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: `${creator.name}'s polls`,
        }),
      ).toBeVisible();

      await expect(
        page.getByRole("button", { name: /open tanstack query devtools/i }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: /open next\.js dev tools/i }),
      ).toHaveCount(0);
      await expect(page.locator("next-route-announcer")).toHaveCount(0);
    },
  );
});
