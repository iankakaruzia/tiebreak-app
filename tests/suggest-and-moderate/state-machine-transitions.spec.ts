// spec: specs/05-suggest-and-moderate.md § 8.1
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Server state machine and authorization", () => {
  test("Ruling on an already-ruled suggestion is a conflict, repeating is a no-op", async ({
    page,
    creator,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const poll = await seedPoll({
      creatorId: creator.id,
      options: [
        "Tacos",
        {
          label: "Pending suggestion",
          suggestedBy: "Sam",
          suggestionStatus: "pending",
        },
        {
          label: "Declined suggestion",
          suggestedBy: "Riley",
          suggestionStatus: "declined",
        },
        {
          label: "Approved suggestion",
          suggestedBy: "Kai",
          suggestionStatus: "approved",
        },
      ],
    });

    await page.goto(poll.creatorPath);

    const pendingId = poll.optionIds["Pending suggestion"];
    const declinedId = poll.optionIds["Declined suggestion"];
    const approvedId = poll.optionIds["Approved suggestion"];

    const resApproveDeclined = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: declinedId, action: "approve" },
      },
    );
    expect(resApproveDeclined.status()).toBe(409);
    const bodyApproveDeclined = await resApproveDeclined.json();
    const msgApproveDeclined =
      bodyApproveDeclined?.error?.message ??
      (Array.isArray(bodyApproveDeclined)
        ? bodyApproveDeclined[0]?.error?.message
        : undefined);
    expect(msgApproveDeclined).toContain(
      "That suggestion was already ruled on.",
    );

    const res1stDecline = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: pendingId, action: "decline" },
      },
    );
    expect(res1stDecline.status()).toBe(200);
    const body1stDecline = await res1stDecline.json();
    const status1st =
      body1stDecline?.result?.data?.suggestionStatus ??
      (Array.isArray(body1stDecline)
        ? body1stDecline[0]?.result?.data?.suggestionStatus
        : undefined);
    expect(status1st).toBe("declined");

    const res2ndDecline = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: pendingId, action: "decline" },
      },
    );
    expect(res2ndDecline.status()).toBe(200);
    const body2ndDecline = await res2ndDecline.json();
    const status2nd =
      body2ndDecline?.result?.data?.suggestionStatus ??
      (Array.isArray(body2ndDecline)
        ? body2ndDecline[0]?.result?.data?.suggestionStatus
        : undefined);
    expect(status2nd).toBe("declined");

    const resDeclD = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: declinedId, action: "decline" },
      },
    );
    expect(resDeclD.status()).toBe(200);

    const res1stApprove = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: approvedId, action: "approve" },
      },
    );
    expect(res1stApprove.status()).toBe(200);

    const res2ndApprove = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: approvedId, action: "approve" },
      },
    );
    expect(res2ndApprove.status()).toBe(200);
    const body2ndApprove = await res2ndApprove.json();
    const status2ndApprove =
      body2ndApprove?.result?.data?.suggestionStatus ??
      (Array.isArray(body2ndApprove)
        ? body2ndApprove[0]?.result?.data?.suggestionStatus
        : undefined);
    expect(status2ndApprove).toBe("approved");

    const res1stRestore = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: pendingId, action: "restore" },
      },
    );
    expect(res1stRestore.status()).toBe(200);
    const body1stRestore = await res1stRestore.json();
    const status1stRestore =
      body1stRestore?.result?.data?.suggestionStatus ??
      (Array.isArray(body1stRestore)
        ? body1stRestore[0]?.result?.data?.suggestionStatus
        : undefined);
    expect(status1stRestore).toBe("pending");

    const res2ndRestore = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: pendingId, action: "restore" },
      },
    );
    expect(res2ndRestore.status()).toBe(200);
    const body2ndRestore = await res2ndRestore.json();
    const status2ndRestore =
      body2ndRestore?.result?.data?.suggestionStatus ??
      (Array.isArray(body2ndRestore)
        ? body2ndRestore[0]?.result?.data?.suggestionStatus
        : undefined);
    expect(status2ndRestore).toBe("pending");

    await page.reload();
    await expect(
      page.getByRole("region", { name: "Suggestion from Sam" }),
    ).toBeVisible();
  });
});
