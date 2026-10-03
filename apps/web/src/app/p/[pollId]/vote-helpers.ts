export const TINTS = ["f8c9b9", "cbe2d8", "f6e0a4", "e3d2f2"] as const;

export type Tint = (typeof TINTS)[number];

export function getVoterToken(pollId: string): string {
  const storageKey = `tiebreak:voter:${pollId}`;
  try {
    const existingToken = localStorage.getItem(storageKey);
    if (existingToken) return existingToken;
  } catch {
    // Storage can be blocked by browser privacy settings.
  }

  const token = crypto.randomUUID();
  try {
    localStorage.setItem(storageKey, token);
  } catch {
    // The in-memory token still lets this visit cast once.
  }
  return token;
}

export function getAvatarUrl(seed: string, tint: string): string {
  const url = new URL("https://api.dicebear.com/9.x/micah/svg");
  url.searchParams.set("seed", seed);
  url.searchParams.set("backgroundColor", tint);
  return url.toString();
}
