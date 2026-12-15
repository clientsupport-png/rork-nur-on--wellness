import { type RefObject, useEffect } from "react";

import { prefersReducedMotion } from "@/lib/env";
import { page } from "@/scroll/page";

interface ScrollProgressOptions {
  /** Fraction of viewport height past the bottom edge before enter begins (default 0.06). */
  enterOffset?: number;
  /** Fraction of viewport height over which --e3-enter reaches 1 (default 0.86). */
  enterSpan?: number;
  /** Optional raw linear enter variable alongside eased --e3-enter. */
  includeRaw?: boolean;
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const easeOutQuad = (t: number): number => 1 - (1 - t) * (1 - t);

/**
 * Drives GPU-only scroll-linked CSS custom properties (`--e3-enter`, `--e3-leave`)
 * on a section element via the app's single zero-layout-thrash `page.follow` loop.
 * Resolves immediately to resting state (`1` / `0`) under `prefers-reduced-motion`.
 */
export function useSectionScrollProgress(
  ref: RefObject<HTMLElement | null>,
  options: ScrollProgressOptions = {},
): void {
  const { enterOffset = 0.06, enterSpan = 0.86, includeRaw = false } = options;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (prefersReducedMotion()) {
      el.style.setProperty("--e3-enter", "1");
      if (includeRaw) el.style.setProperty("--e3-enter-raw", "1");
      el.style.setProperty("--e3-leave", "0");
      return;
    }

    let vh = window.innerHeight || 900;
    let topY = 0;
    let height = 600;
    let lastEnter = -1;
    let lastRaw = -1;
    let lastLeave = -1;

    const stop = page.follow({
      measure() {
        vh = Math.max(1, window.innerHeight || 900);
        const rect = el.getBoundingClientRect();
        topY = rect.top + window.scrollY;
        height = Math.max(1, rect.height);
      },
      frame(y) {
        const offsetPx = vh * enterOffset;
        const span = Math.max(1, vh * enterSpan);
        const rawEnter = clamp01((y + vh - topY - offsetPx) / span);
        const easedEnter = easeOutQuad(rawEnter);
        const leaveDenom = Math.max(1, Math.min(height, vh));
        const rawLeave = clamp01((y - topY) / leaveDenom);

        if (Math.abs(easedEnter - lastEnter) > 0.0005) {
          lastEnter = easedEnter;
          el.style.setProperty("--e3-enter", easedEnter.toFixed(4));
        }
        if (includeRaw && Math.abs(rawEnter - lastRaw) > 0.0005) {
          lastRaw = rawEnter;
          el.style.setProperty("--e3-enter-raw", rawEnter.toFixed(4));
        }
        if (Math.abs(rawLeave - lastLeave) > 0.0005) {
          lastLeave = rawLeave;
          el.style.setProperty("--e3-leave", rawLeave.toFixed(4));
        }
      },
    });

    page.invalidate();
    return stop;
  }, [ref, enterOffset, enterSpan, includeRaw]);
}
