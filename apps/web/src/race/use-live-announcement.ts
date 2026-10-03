import { useEffect, useRef, useState } from "react";

export const ANNOUNCE_EVERY_MS = 20_000;

/**
 * Text for the page's one polite live region. Empty on load, then the latest
 * summary at most once per interval, so a busy poll cannot flood a screen reader.
 */
export function useLiveAnnouncement(summary: string) {
  const [announced, setAnnounced] = useState("");
  const heard = useRef(summary);
  const lastSpoke = useRef(Number.NEGATIVE_INFINITY);

  useEffect(() => {
    if (summary === heard.current) return;
    // The first summary after loading is the page's starting state, not news.
    if (!heard.current) {
      heard.current = summary;
      return;
    }
    const wait = Math.max(
      0,
      lastSpoke.current + ANNOUNCE_EVERY_MS - Date.now(),
    );
    const timer = setTimeout(() => {
      heard.current = summary;
      lastSpoke.current = Date.now();
      setAnnounced(summary);
    }, wait);
    return () => clearTimeout(timer);
  }, [summary]);

  return announced;
}
