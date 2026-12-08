import { useCallback, useEffect, useRef, useState } from "react";

import { FINE_POINTER_QUERY, REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/env";

const LOWER_GLYPHS = "aeiounrsltmcdh";
const UPPER_GLYPHS = "AEIOUNRSLTMCDH";

function pickGlyph(source: string, step: number): string {
  if (!/[A-Za-z]/.test(source)) return source;
  const pool = source === source.toUpperCase() ? UPPER_GLYPHS : LOWER_GLYPHS;
  const idx = Math.abs((source.charCodeAt(0) * 13 + step * 7) % pool.length);
  return pool[idx] ?? source;
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) * (1 - t) * (1 - t);
}

interface E3ScrambleTextProps {
  text: string;
  /** When the initial settle plays: on viewport entry, immediately on mount, or hover-only. */
  trigger?: "view" | "mount" | "hover";
  /** Allow fine-pointer hover to gently replay the settle. */
  replayOnHover?: boolean;
  /** Duration of the settle in ms. */
  duration?: number;
  /** Initial delay before starting in ms. */
  delay?: number;
  className?: string;
}

/**
 * Calm, editorial letter-settling animation ("scrambled words").
 * Uses a restrained vowel-weighted Latin cadence and locks layout width via a
 * single-cell inline-grid so surrounding typography never shifts.
 */
export function E3ScrambleText({
  text,
  trigger = "view",
  replayOnHover = false,
  duration = 720,
  delay = 0,
  className = "",
}: E3ScrambleTextProps) {
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const finePointer = useMediaQuery(FINE_POINTER_QUERY);
  const rootRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const seenRef = useRef(false);
  const [frameState, setFrameState] = useState<{ target: string; value: string } | null>(null);

  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const runScramble = useCallback(
    (target: string, runDuration: number, startDelay = 0) => {
      stop();
      if (reduced || target.length === 0) return;

      const chars = Array.from(target);
      const total = chars.length;

      const begin = () => {
        const startTime = performance.now();
        let lastStep = -1;

        const tick = (now: number) => {
          const raw = Math.min(1, (now - startTime) / Math.max(180, runDuration));
          const progress = easeOutCubic(raw);
          // Calm ~42ms glyph cadence so transitions feel silky rather than noisy.
          const step = Math.floor((now - startTime) / 42);
          const resolvedCount = Math.floor(progress * total);

          if (raw >= 1) {
            setFrameState({ target, value: target });
            rafRef.current = null;
            return;
          }

          if (step !== lastStep) {
            lastStep = step;
            let next = "";
            for (let i = 0; i < total; i += 1) {
              const ch = chars[i];
              if (i < resolvedCount) {
                next += ch;
              } else if (i < resolvedCount + 4) {
                // Only scramble a soft trailing wave of up to 4 characters ahead of the settle front.
                next += pickGlyph(ch, step + i);
              } else {
                next += pickGlyph(ch, Math.floor(step / 2) + i * 3);
              }
            }
            setFrameState({ target, value: next });
          }

          rafRef.current = window.requestAnimationFrame(tick);
        };

        rafRef.current = window.requestAnimationFrame(tick);
      };

      if (startDelay > 0) {
        timeoutRef.current = window.setTimeout(begin, startDelay);
      } else {
        begin();
      }
    },
    [reduced, stop],
  );

  useEffect(() => {
    if (reduced || trigger === "hover") {
      return () => stop();
    }

    if (trigger === "mount") {
      seenRef.current = true;
      runScramble(text, duration, delay);
      return () => stop();
    }

    // trigger === "view"
    if (seenRef.current) {
      // Text prop changed after already visible (e.g. tab switch): settle softly.
      runScramble(text, Math.min(duration, 560), 0);
      return () => stop();
    }

    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      seenRef.current = true;
      runScramble(text, duration, delay);
      return () => stop();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            seenRef.current = true;
            runScramble(text, duration, delay);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "0px 0px -32px 0px", threshold: 0.15 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [delay, duration, reduced, runScramble, stop, text, trigger]);

  const handlePointerEnter = () => {
    if (reduced || !finePointer) return;
    if (trigger === "hover" || replayOnHover) {
      runScramble(text, Math.min(duration, 460), 0);
    }
  };

  const visibleText =
    reduced || !frameState || frameState.target !== text ? text : frameState.value;

  return (
    <span
      ref={rootRef}
      className={`e3-scramble${className ? ` ${className}` : ""}`}
      onPointerEnter={handlePointerEnter}
    >
      <span className="e3-scramble__ghost" aria-hidden="true">
        {text}
      </span>
      <span className="e3-scramble__live" aria-hidden="true">
        {visibleText}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
