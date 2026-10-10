// spec: specs/03-create-and-share.md § 6.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const futureDate = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

const VALID_PAYLOAD = {
  title: "Unauthorized test",
  options: ["a", "b"],
  closesAt: futureDate,
  type: "single",
  maxChoices: 1,
  suggestionsEnabled: true,
};

test.describe("Failure and server enforcement", () => {
  test("Creating a poll without a session is rejected", async ({ browser }) => {
    // 1. Starting state: no session (use a fresh context without the creator cookies).
    const signedOutCtx = await browser.newContext();
    try {
      const signedOutPage = await signedOutCtx.newPage();

      // POST a valid payload to /api/trpc/polls.create without a session.
      const response = await signedOutCtx.request.post(
        "http://localhost:3101/api/trpc/polls.create?batch=1",
        {
          headers: { "Content-Type": "application/json" },
          data: JSON.stringify({ "0": { json: VALID_PAYLOAD } }),
        },
      );

      // expect: HTTP 401, error code UNAUTHORIZED
      expect(response.status()).toBe(401);
      const body = (await response.json()) as Array<{
        error?: { data?: { code?: string }; message?: string };
      }>;
      const trpcError = Array.isArray(body) ? body[0]?.error : undefined;
      expect(trpcError?.data?.code).toBe("UNAUTHORIZED");
      expect(trpcError?.message).toContain("Authentication required");

      // 2. Navigate the same signed-out context to /polls/new.
      await signedOutPage.goto("http://localhost:3101/polls/new");

      // expect: Redirected to /login
      await expect(signedOutPage).toHaveURL(/\/login$/);
    } finally {
      await signedOutCtx.close();
    }
  });
});
