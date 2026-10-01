import { describe, expect, test } from "vitest";

import { resolveShareOrigin } from "./share-origin";

describe("resolveShareOrigin", () => {
  test("uses the configured canonical origin for non-local requests", () => {
    expect(
      resolveShareOrigin(
        "https://attacker.example",
        "https://tiebreak.example.com",
      ),
    ).toBe("https://tiebreak.example.com");
  });

  test("preserves the actual localhost origin during development", () => {
    expect(
      resolveShareOrigin(
        "http://localhost:3001",
        "https://tiebreak.example.com",
      ),
    ).toBe("http://localhost:3001");
  });
});
