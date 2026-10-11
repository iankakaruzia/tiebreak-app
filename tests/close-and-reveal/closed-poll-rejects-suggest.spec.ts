// spec: specs/07-close-and-reveal.md § 4.2
// seed: tests/seed.voter.spec.ts

import { expect, test } from "../fixtures";
import { callSuggest, parseTrpcError } from "./helpers";

test.describe("Closed-poll enforcement (public)", () => {
  test("Server rejects suggest on a settled poll and the UI hides the form", async ({
    page,
    request,
    seedPoll,
  }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? "http://localhost:3101";

    const poll = await seedPoll({
      state: "settled",
      suggestionsEnabled: true,
      options: [
        { label: "Tacos", votes: ["Priya", "Ada"] },
        { label: "Ramen", votes: ["Kai"] },
      ],
    });

    await page.goto(poll.votePath);

    await expect(
      page.getByRole("button", { name: /suggest something else/i }),
    ).toHaveCount(0);
    await expect(page.getByText(/suggest something else/i)).toHaveCount(0);

    const res = await callSuggest(request, baseURL, {
      pollId: poll.id,
      label: "Pho",
      voterName: "Tester",
      voterAvatar: { seed: "Priya", tint: "cbe2d8" },
      voterToken: `tester-suggest-${crypto.randomUUID()}`,
    });

    expect(res.status()).toBe(409);
    const { message, code } = parseTrpcError(await res.json());
    expect(code).toBe("CONFLICT");
    expect(message).toContain("Voting has closed.");

    await page.reload();
    await expect(page.getByText("Pho")).toHaveCount(0);
  });
});
