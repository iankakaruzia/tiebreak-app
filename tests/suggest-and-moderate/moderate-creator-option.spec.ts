// spec: specs/05-suggest-and-moderate.md § 8.3
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("Server state machine and authorization", () => {
  test("A creator-authored option cannot be moderated", async ({
    page,
    creator,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const poll = await seedPoll({
      creatorId: creator.id,
      options: ["Tacos", "Ramen"],
    });

    await page.goto(poll.creatorPath);

    const tacosId = poll.optionIds.Tacos;

    const resDeclineTacos = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: { pollId: poll.id, optionId: tacosId, action: "decline" },
      },
    );
    expect(resDeclineTacos.status()).toBe(404);
    const bodyDeclineTacos = await resDeclineTacos.json();
    const codeDeclineTacos =
      bodyDeclineTacos?.error?.data?.code ??
      (Array.isArray(bodyDeclineTacos)
        ? bodyDeclineTacos[0]?.error?.data?.code
        : undefined);
    expect(codeDeclineTacos).toBe("NOT_FOUND");

    const resRandomId = await page.request.post(
      `${baseURL}/api/trpc/polls.moderateSuggestion`,
      {
        headers: { "Content-Type": "application/json" },
        data: {
          pollId: poll.id,
          optionId: "00000000-0000-0000-0000-000000000000",
          action: "decline",
        },
      },
    );
    expect(resRandomId.status()).toBe(404);
    const bodyRandomId = await resRandomId.json();
    const codeRandomId =
      bodyRandomId?.error?.data?.code ??
      (Array.isArray(bodyRandomId)
        ? bodyRandomId[0]?.error?.data?.code
        : undefined);
    expect(codeRandomId).toBe("NOT_FOUND");

    await page.reload();
    await expect(
      page.getByRole("region", { name: "Other options" }).getByText("Tacos"),
    ).toBeVisible();
  });
});
