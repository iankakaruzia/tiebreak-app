// spec: specs/06-live-race.md § 5.2
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

test.describe("No attribution while open (creator)", () => {
  test("getCreatorPoll response carries counts but no voter names per option", async ({
    page,
    creator,
    seedPoll,
  }) => {
    const poll = await seedPoll({
      creatorId: creator.id,
      creatorName: creator.name,
      options: [
        { label: "Tacos", votes: ["Ada", "Kai"] },
        { label: "Ramen", votes: ["Noor"] },
        { label: "Burgers", votes: [] },
      ],
    });

    const responsePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/trpc/polls.getCreatorPoll") &&
        res.status() === 200,
    );

    await page.goto(poll.creatorPath);
    const response = await responsePromise;

    expect(response.status()).toBe(200);

    const json = await response.json();
    const data = Array.isArray(json)
      ? json[0]?.result?.data
      : json?.result?.data;

    const race = data?.race;
    expect(race).toBeDefined();

    const raceStr = JSON.stringify(race);
    expect(raceStr).not.toContain("Ada");
    expect(raceStr).not.toContain("Kai");
    expect(raceStr).not.toContain("Noor");
    expect(raceStr).not.toContain("voterName");
    expect(raceStr).not.toContain("voterToken");
    expect(raceStr).not.toContain("e2e-voter-");

    const crew = data?.crew;
    expect(crew).toBeDefined();
    expect(crew).toHaveProperty("count");
    const crewStr = JSON.stringify(crew);
    expect(crewStr).not.toContain("e2e-voter-");
    expect(crewStr).not.toContain("voterName");
    expect(crewStr).not.toContain("voterToken");
    expect(crew).toEqual(
      expect.objectContaining({
        count: 3,
        recent: expect.arrayContaining([
          expect.objectContaining({
            seed: expect.any(String),
            tint: expect.any(String),
          }),
        ]),
        lastCastAt: expect.any(String),
      }),
    );

    const lead = race?.lead;
    if (lead) {
      expect(lead).not.toHaveProperty("backerNames");
      expect(lead).not.toHaveProperty("voters");
    }
    const pack = race?.pack ?? [];
    for (const option of pack) {
      expect(option).not.toHaveProperty("backerNames");
      expect(option).not.toHaveProperty("voters");
    }
  });
});
