// spec: specs/03-create-and-share.md § 6.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

// tRPC httpBatchLink format: POST /api/trpc/[proc]?batch=1 with body {"0":{...}}
async function trpcPost(
  page: import("@playwright/test").Page,
  payload: Record<string, unknown>,
) {
  return page.evaluate(
    async ({ payload }) => {
      const res = await fetch("/api/trpc/polls.create?batch=1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "0": payload }),
        credentials: "include",
      });
      const text = await res.text();
      let body: unknown;
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
      return { status: res.status, body };
    },
    { payload },
  );
}

const futureDate = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

const VALID_BASE = {
  title: "Server validation test",
  options: ["a", "b"],
  closesAt: futureDate,
  type: "single",
  maxChoices: 1,
  suggestionsEnabled: true,
};

test.describe("Failure and server enforcement", () => {
  test("Server rejects invalid create payloads", async ({
    page,
    creator: _creator,
  }) => {
    // Navigate to the app so we have a page context with session cookies.
    await page.goto("/polls/new");

    // 1. Baseline payload succeeds.
    const baseline = await trpcPost(page, VALID_BASE);
    expect(baseline.status).toBe(200);

    // 2. Invalid variants.
    const cases: Array<{
      label: string;
      payload: Record<string, unknown>;
      expectedMessage: string;
    }> = [
      {
        label: "one option",
        payload: { ...VALID_BASE, options: ["a"] },
        expectedMessage: "Too small",
      },
      {
        label: "eleven options",
        payload: {
          ...VALID_BASE,
          options: ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k"],
        },
        expectedMessage: "Too big",
      },
      {
        label: "duplicate options (case-insensitive)",
        payload: { ...VALID_BASE, options: ["a", "A"] },
        expectedMessage: "Options must be unique",
      },
      {
        label: "closesAt in the past",
        payload: {
          ...VALID_BASE,
          closesAt: new Date(Date.now() - 1000).toISOString(),
        },
        expectedMessage: "Closing time must be in the future",
      },
      {
        label: "single with maxChoices 2",
        payload: { ...VALID_BASE, type: "single", maxChoices: 2 },
        expectedMessage: "Single-choice polls allow one choice",
      },
      {
        label: "multi with maxChoices 1",
        payload: { ...VALID_BASE, type: "multi", maxChoices: 1 },
        expectedMessage: "Pick-up-to-N polls require at least two choices",
      },
      {
        label: "multi with maxChoices 3 and two options",
        payload: {
          ...VALID_BASE,
          type: "multi",
          maxChoices: 3,
          options: ["a", "b"],
        },
        expectedMessage: "Choice limit cannot exceed the option count",
      },
    ];

    for (const { label, payload, expectedMessage } of cases) {
      const result = await trpcPost(page, payload);

      // expect: HTTP 400 with error code BAD_REQUEST
      expect(result.status, `${label}: expected HTTP 400`).toBe(400);

      const body = result.body as Array<{
        error?: { data?: { code?: string }; message?: string };
      }>;
      const trpcError = Array.isArray(body) ? body[0]?.error : undefined;
      expect(trpcError?.data?.code, `${label}: expected BAD_REQUEST code`).toBe(
        "BAD_REQUEST",
      );
      expect(
        trpcError?.message,
        `${label}: expected message to contain "${expectedMessage}"`,
      ).toContain(expectedMessage);
    }
  });
});
