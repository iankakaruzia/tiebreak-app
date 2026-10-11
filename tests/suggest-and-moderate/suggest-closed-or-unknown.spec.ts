// spec: specs/05-suggest-and-moderate.md § 4.5
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";

test.describe("Suggestion rules", () => {
  test("Suggesting on a closed or unknown poll is refused", async ({
    page,
    request,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const settledPoll = await seedPoll({
      state: "settled",
      options: ["Tacos", "Ramen"],
    });
    const expiredPoll = await seedPoll({
      state: "expired",
      options: ["Tacos", "Ramen"],
    });

    const resSettled = await request.post(`${baseURL}/api/trpc/polls.suggest`, {
      headers: { "Content-Type": "application/json" },
      data: {
        pollId: settledPoll.id,
        label: "Nachos",
        voterName: "Riley",
        voterAvatar: { seed: "Priya", tint: "f8c9b9" },
        voterToken: `tok-closed-settled-${settledPoll.id}`,
      },
    });

    expect(resSettled.status()).toBe(409);
    const bodySettled = await resSettled.json();
    const msgSettled =
      bodySettled?.error?.message ??
      (Array.isArray(bodySettled) ? bodySettled[0]?.error?.message : undefined);
    const codeSettled =
      bodySettled?.error?.data?.code ??
      (Array.isArray(bodySettled)
        ? bodySettled[0]?.error?.data?.code
        : undefined);
    expect(codeSettled).toBe("CONFLICT");
    expect(msgSettled).toContain("Voting has closed.");

    const resExpired = await request.post(`${baseURL}/api/trpc/polls.suggest`, {
      headers: { "Content-Type": "application/json" },
      data: {
        pollId: expiredPoll.id,
        label: "Nachos",
        voterName: "Riley",
        voterAvatar: { seed: "Priya", tint: "f8c9b9" },
        voterToken: `tok-closed-expired-${expiredPoll.id}`,
      },
    });

    expect(resExpired.status()).toBe(409);
    const bodyExpired = await resExpired.json();
    const msgExpired =
      bodyExpired?.error?.message ??
      (Array.isArray(bodyExpired) ? bodyExpired[0]?.error?.message : undefined);
    const codeExpired =
      bodyExpired?.error?.data?.code ??
      (Array.isArray(bodyExpired)
        ? bodyExpired[0]?.error?.data?.code
        : undefined);
    expect(codeExpired).toBe("CONFLICT");
    expect(msgExpired).toContain("Voting has closed.");

    const resUnknown = await request.post(`${baseURL}/api/trpc/polls.suggest`, {
      headers: { "Content-Type": "application/json" },
      data: {
        pollId: "does-not-exist",
        label: "Nachos",
        voterName: "Riley",
        voterAvatar: { seed: "Priya", tint: "f8c9b9" },
        voterToken: "tok-unknown",
      },
    });

    expect(resUnknown.status()).toBe(404);
    const bodyUnknown = await resUnknown.json();
    const msgUnknown =
      bodyUnknown?.error?.message ??
      (Array.isArray(bodyUnknown) ? bodyUnknown[0]?.error?.message : undefined);
    const codeUnknown =
      bodyUnknown?.error?.data?.code ??
      (Array.isArray(bodyUnknown)
        ? bodyUnknown[0]?.error?.data?.code
        : undefined);
    expect(codeUnknown).toBe("NOT_FOUND");
    expect(msgUnknown).toContain("Poll not found");

    const closingPoll = await seedPoll({
      suggestionsEnabled: true,
      closesInMs: 4000,
      options: ["Tacos", "Ramen"],
    });

    await page.goto(closingPoll.votePath);
    await page.getByRole("textbox", { name: "Your name" }).fill("Riley");
    await page.getByRole("button", { name: "Suggest something else" }).click();

    const dialog = page.getByRole("dialog", { name: "Suggest something else" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("textbox", { name: "Your idea" }).fill("Pho");

    const closesAt = Date.now() + 4000;
    await expect
      .poll(() => Date.now(), { timeout: 6000, intervals: [100, 500] })
      .toBeGreaterThan(closesAt);

    await dialog.getByRole("button", { name: "Send suggestion" }).click();

    await expect(
      dialog.getByRole("alert").filter({ hasText: /voting has closed\./i }),
    ).toBeVisible();
  });
});
