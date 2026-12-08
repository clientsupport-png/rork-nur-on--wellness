import { useLayoutEffect, useRef, type RefObject } from "react";

import { prefersReducedMotion } from "@/lib/env";
import type { gsap } from "@/lib/gsap";
import { rise as raise } from "@/lib/rise";
import { arrive } from "@/scroll/arrive";

export interface LineRevealOptions {
  /** Controlled: the lines rise when true and sink when false. Leave undefined to play once on scroll. */
  play?: boolean;
  /** Seconds before the first line moves. */
  delay?: number;
  stagger?: number;
  duration?: number;
  /** How far down the screen the text's top has risen when it plays, 0–1. Used when `play` is undefined. */
  start?: number;
  /** How far below its mask a line starts, in percent of its own height. Raise it for deeper masks. */
  rise?: number;
}

/**
 * Raises every `.ln` inside `ref` through its `.lm` mask. The lines are fixed in the markup, so nothing
 * has to be measured or re-split when fonts load or the viewport changes. Reduced motion: no-op.
 */
export function useLineReveal(ref: RefObject<HTMLElement | null>, options: LineRevealOptions = {}): void {
  const { play, delay = 0, stagger = 0.09, duration = 1.25, start = 0.86, rise = 118 } = options;
  const controlled = play !== undefined;
  const wanted = play === true;
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (root === null || prefersReducedMotion()) return undefined;
    const lines = Array.from(root.querySelectorAll<HTMLElement>(".ln"));
    if (lines.length === 0) return undefined;

    const tween = raise(lines, { from: rise, duration, stagger, delay, paused: true });
    tweenRef.current = tween;

    const stop = controlled ? null : arrive(root, { at: start }, () => tween.play());

    return () => {
      stop?.();
      tween.kill();
      tweenRef.current = null;
      for (const line of lines) line.style.removeProperty("transform");
    };
  }, [ref, controlled, delay, stagger, duration, start, rise]);

  // Declared after the effect above, so the tween already exists when this one runs.
  useLayoutEffect(() => {
    const tween = tweenRef.current;
    if (!controlled || tween === null) return;
    if (wanted) tween.play();
    else if (tween.progress() > 0) tween.reverse();
  }, [controlled, wanted, delay, stagger, duration, start, rise]);
}
