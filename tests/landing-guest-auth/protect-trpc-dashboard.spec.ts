import { expect, test } from "../fixtures";

test.describe("Route protection", () => {
  test("Protected dashboard tRPC query rejects without a session", async ({
    page,
    request,
    creator,
    seedPoll,
  }) => {
    const response = await request.get("/api/trpc/dashboard");
    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body.error.data.code).toBe("UNAUTHORIZED");
    expect(body.error.message).toBe("Authentication required");
    expect(body).not.toHaveProperty("result");

    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
    });
    const signedIn = await page.request.get("/api/trpc/dashboard");
    expect(signedIn.status()).toBe(200);
    const signedInBody = await signedIn.json();
    expect(Array.isArray(signedInBody.result.data.open)).toBe(true);
    expect(
      signedInBody.result.data.open.map((p: { id: string }) => p.id),
    ).toContain(poll.id);
  });
});
