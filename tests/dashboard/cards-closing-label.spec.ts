// spec: specs/02-dashboard.md § 3.4
// seed: tests/seed.spec.ts

import { expect, test } from "../fixtures";

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

function expectedClosingLabel(now: number, closesInMs: number) {
  const date = new Date(now + closesInMs);
  const current = new Date(now);
  const today = new Date(
    current.getFullYear(),
    current.getMonth(),
    current.getDate(),
  );
  const closingDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const dayOffset = Math.round((closingDay.getTime() - today.getTime()) / DAY);
  const time = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);

  if (dayOffset === 0) return `Closes today at ${time}`;
  if (dayOffset === 1) return `Closes tomorrow at ${time}`;
  const weekday = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
  }).format(date);
  return `Closes ${weekday} at ${time}`;
}

test.describe("Poll cards", () => {
  test("Closing label: today, tomorrow and weekday", async ({
    page,
    creator,
    seedPoll,
  }) => {
    // Freeze the browser clock before seeding so the client and server use the
    // same calendar-day reference without relying on a particular run date.
    const frozenNow = Date.now();
    await page.clock.install({ time: frozenNow });

    // Fixture: polls closing in 1h (today), ~30h (tomorrow), 4 days (weekday name).
    await seedPoll({
      creatorId: creator.id,
      now: frozenNow,
      title: "Soonest",
      closesInMs: HOUR,
    });
    await seedPoll({
      creatorId: creator.id,
      now: frozenNow,
      title: "Tomorrow",
      closesInMs: 30 * HOUR,
    });
    await seedPoll({
      creatorId: creator.id,
      now: frozenNow,
      title: "Later",
      closesInMs: 4 * DAY,
    });

    await page.goto("/dashboard");

    // expect: Soonest poll reads 'Closes today at <time>'
    await expect(
      page.getByText(expectedClosingLabel(frozenNow, HOUR), { exact: true }),
    ).toBeVisible();

    // expect: 30h poll reads 'Closes tomorrow at ...' or a weekday label.
    await expect(
      page.getByText(expectedClosingLabel(frozenNow, 30 * HOUR), {
        exact: true,
      }),
    ).toBeVisible();

    // expect: 4-day poll reads 'Closes <full weekday name> at <time>'
    await expect(
      page.getByText(expectedClosingLabel(frozenNow, 4 * DAY), {
        exact: true,
      }),
    ).toBeVisible();
  });
});
