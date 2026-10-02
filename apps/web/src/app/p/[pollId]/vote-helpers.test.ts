import { beforeEach, describe, expect, test, vi } from "vitest";

import { getAvatarUrl, getVoterToken, TINTS } from "./vote-helpers";

describe("vote helpers", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  test("reuses the existing voter token for the same poll", () => {
    localStorage.setItem("tiebreak:voter:poll-1", "existing-token");

    expect(getVoterToken("poll-1")).toBe("existing-token");
  });

  test("creates and persists a voter token when the poll has none", () => {
    vi.spyOn(crypto, "randomUUID").mockReturnValue("generated-token");

    expect(getVoterToken("poll-1")).toBe("generated-token");
    expect(localStorage.getItem("tiebreak:voter:poll-1")).toBe(
      "generated-token",
    );
  });

  test("returns an ephemeral token when storage is unavailable", () => {
    vi.spyOn(crypto, "randomUUID").mockReturnValue("ephemeral-token");
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });

    expect(getVoterToken("poll-1")).toBe("ephemeral-token");
  });

  test("keeps the tint choices in the approved order", () => {
    expect(TINTS).toEqual(["f8c9b9", "cbe2d8", "f6e0a4", "e3d2f2"]);
  });

  test("encodes the avatar seed and tint in the Micah URL", () => {
    const url = new URL(getAvatarUrl("A name & more?", "f8c9b9"));

    expect(url.origin + url.pathname).toBe(
      "https://api.dicebear.com/9.x/micah/svg",
    );
    expect(url.searchParams.get("seed")).toBe("A name & more?");
    expect(url.searchParams.get("backgroundColor")).toBe("f8c9b9");
    expect(url.search).toContain("seed=A+name+%26+more%3F");
  });
});
