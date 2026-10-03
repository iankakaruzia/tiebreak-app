import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import {
  ANNOUNCE_EVERY_MS,
  useLiveAnnouncement,
} from "./use-live-announcement";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const setup = () =>
  renderHook(({ summary }) => useLiveAnnouncement(summary), {
    initialProps: { summary: "A leads." },
  });

test("says nothing when the page loads", () => {
  const hook = setup();
  act(() => {
    vi.advanceTimersByTime(ANNOUNCE_EVERY_MS * 2);
  });

  expect(hook.result.current).toBe("");
});

test("announces the first change without waiting out the throttle", () => {
  const hook = setup();
  hook.rerender({ summary: "B leads." });
  act(() => {
    vi.advanceTimersByTime(0);
  });

  expect(hook.result.current).toBe("B leads.");
});

test("holds later changes and then says only the latest", () => {
  const hook = setup();
  hook.rerender({ summary: "B leads." });
  act(() => {
    vi.advanceTimersByTime(0);
  });
  hook.rerender({ summary: "C leads." });
  hook.rerender({ summary: "D leads." });
  act(() => {
    vi.advanceTimersByTime(ANNOUNCE_EVERY_MS - 1);
  });
  expect(hook.result.current).toBe("B leads.");

  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(hook.result.current).toBe("D leads.");
});

test("stays silent when the first summary arrives after loading", () => {
  const hook = renderHook(({ summary }) => useLiveAnnouncement(summary), {
    initialProps: { summary: "" },
  });
  hook.rerender({ summary: "A leads." });
  act(() => {
    vi.advanceTimersByTime(ANNOUNCE_EVERY_MS * 2);
  });
  expect(hook.result.current).toBe("");

  hook.rerender({ summary: "B leads." });
  act(() => {
    vi.advanceTimersByTime(0);
  });
  expect(hook.result.current).toBe("B leads.");
});
