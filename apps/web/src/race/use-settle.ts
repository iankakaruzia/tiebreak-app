import { type RefObject, useLayoutEffect, useRef } from "react";

/**
 * When rows change rank, slide each from where it was to where it is, so a
 * reorder reads as movement instead of a misread. Off under reduced motion.
 */
export function useSettle(list: RefObject<HTMLElement | null>, order: string) {
  const tops = useRef(new Map<string, number>());

  // biome-ignore lint/correctness/useExhaustiveDependencies: order is the trigger; the effect reads the DOM
  useLayoutEffect(() => {
    const rows = list.current?.querySelectorAll<HTMLElement>("[data-settle]");
    if (!rows) return;
    const still =
      typeof window.matchMedia !== "function" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, number>();

    for (const row of rows) {
      const id = row.dataset.settle ?? "";
      const top = row.offsetTop;
      const previous = tops.current.get(id);
      next.set(id, top);
      if (still || previous === undefined || previous === top) continue;
      row.animate?.(
        [
          { transform: `translateY(${previous - top}px)` },
          { transform: "none" },
        ],
        { duration: 300, easing: "ease-out" },
      );
    }
    tops.current = next;
  }, [list, order]);
}
