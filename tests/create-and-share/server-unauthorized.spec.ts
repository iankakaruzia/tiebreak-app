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
  test("Creating a poll without a session is rejected", async ({
    browser,
    baseURL,
  }) => {
    const signedOutCtx = await browser.newContext({ baseURL });
    try {
      const signedOutPage = await signedOutCtx.newPage();

      const response = await signedOutCtx.request.post(
        "/api/trpc/polls.create?batch=1",
        {
          headers: { "Content-Type": "application/json" },
          data: JSON.stringify({ "0": { json: VALID_PAYLOAD } }),
        },
      );

      expect(response.status()).toBe(401);
      const body = (await response.json()) as Array<{
        error?: { data?: { code?: string }; message?: string };
      }>;
      const trpcError = Array.isArray(body) ? body[0]?.error : undefined;
      expect(trpcError?.data?.code).toBe("UNAUTHORIZED");
      expect(trpcError?.message).toContain("Authentication required");

      await signedOutPage.goto("/polls/new");

      await expect(signedOutPage).toHaveURL(/\/login$/);
    } finally {
      await signedOutCtx.close();
    }
  });
});
