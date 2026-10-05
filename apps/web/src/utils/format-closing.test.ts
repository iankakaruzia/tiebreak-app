import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { formatClosesLabel } from "./format-closing";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 9, 3, 12, 0));
});
afterEach(() => {
  vi.useRealTimers();
});

test("names today, tomorrow, then the weekday", () => {
  expect(formatClosesLabel(new Date(2026, 9, 3, 19, 0).toISOString())).toMatch(
    /^Closes today at 7:00\sPM$/,
  );
  expect(formatClosesLabel(new Date(2026, 9, 4, 9, 30).toISOString())).toMatch(
    /^Closes tomorrow at 9:30\sAM$/,
  );
  expect(formatClosesLabel(new Date(2026, 9, 9, 19, 0).toISOString())).toMatch(
    /^Closes Friday at 7:00\sPM$/,
  );
});
