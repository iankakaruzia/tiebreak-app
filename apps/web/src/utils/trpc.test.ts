import { describe, expect, test } from "vitest";

import { shouldNotifyQueryError } from "./trpc";

describe("shouldNotifyQueryError", () => {
  test("suppresses not-found errors because the route renders its designed 404", () => {
    expect(shouldNotifyQueryError({ data: { code: "NOT_FOUND" } })).toBe(false);
  });

  test("keeps retry notifications for other query errors", () => {
    expect(
      shouldNotifyQueryError({ data: { code: "INTERNAL_SERVER_ERROR" } }),
    ).toBe(true);
    expect(shouldNotifyQueryError({})).toBe(true);
  });
});
