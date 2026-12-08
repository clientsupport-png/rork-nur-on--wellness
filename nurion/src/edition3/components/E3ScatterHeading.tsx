import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/env";
import { page } from "@/scroll/page";

// Balanced, organic drift vectors [xEm, yEm, rotateDeg] so words feel adrift
// like leaves settling on water without ever colliding or feeling erratic.
const SCATTER_VECTORS: readonly (readonly [number, number, number])[] = [
  [-0.34, -0.26, -3.8],
  [0.26, 0.24, 3.2],
  [-0.22, 0.3, -2.9],
  [0.32, -0.24, 3.6],
  [-0.28, -0.18, -2.4],
  [0.2, 0.28, 2.8],
  [-0.3, 0.22, -3.4],
  [0.28, -0.28, 3.1],
];

function easeBetween(value: number, start: number, end: number): number {
  const t = Math.min(1, Math.max(0, (value - start) / Math.max(0.0001, end - start)));
  return t * t * (3 - 2 * t);
}

interface E3ScatterHeadingProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  id?: string;
  className?: string;
  /**
   * "scroll" ties word assembly smoothly to scroll position via `page.follow`.
   * "reveal" glides words into alignment once visible (ideal for page headers and tab switches).
   */
  mode?: "scroll" | "reveal";
  /** Intensity multiplier for word offsets (default 1). */
  scale?: number;
}

/**
 * Editorial scatter-words heading: words begin gently adrift in x, y, and tilt,
 * then gather smoothly into crisp typographic alignment.
 */
export function E3ScatterHeading({
  text,
  as: Tag = "h2",
  id,
  className = "",
  mode = "scroll",
  scale = 1,
}: E3ScatterHeadingProps) {
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const shortViewport = useMediaQuery("(max-height: 520px)");
  const rootRef = useRef<HTMLElement>(null);
  const [settledText, setSettledText] = useState<string | null>(null);
  const settled = reduced || settledText === text;

  const words = text.trim().split(/\s+/).filter(Boolean);

  // Scroll-linked assembly (zero React re-renders per frame).
  useLayoutEffect(() => {
    if (mode !== "scroll") return;
    const node = rootRef.current;
    if (!node || reduced || shortViewport) return;

    const wordNodes = Array.from(node.querySelectorAll<HTMLElement>("[data-e3-scatter-word]"));
    if (wordNodes.length === 0) return;

    let top = 0;
    let lastKey = "";

    const stop = page.follow({
      measure() {
        top = node.getBoundingClientRect().top + page.y;
      },
      frame(y) {
        const relative = (y - top) / Math.max(1, page.height);
        // Gather cleanly from bottom edge (-0.96) to comfortable upper-mid reading zone (-0.40).
        const progress = easeBetween(relative, -0.96, -0.4);
        const key = progress.toFixed(3);
        if (key === lastKey) return;
        lastKey = key;

        const maxStagger = Math.min(0.28, Math.max(0, (wordNodes.length - 1) * 0.048));
        const perWord = wordNodes.length > 1 ? maxStagger / (wordNodes.length - 1) : 0;

        wordNodes.forEach((wordNode, index) => {
          const offset = index * perWord;
          const assembled = easeBetween(progress, offset, Math.min(1, 0.7 + offset));
          wordNode.style.setProperty("--e3-word-spread", (1 - assembled).toFixed(3));
        });
      },
    });

    return () => {
      stop();
      wordNodes.forEach((wordNode) => wordNode.style.removeProperty("--e3-word-spread"));
    };
  }, [mode, reduced, shortViewport, text]);

  // Viewport / mount reveal assembly (ideal for page headers & category switches).
  useEffect(() => {
    if (mode !== "reveal" || reduced) return;
    const node = rootRef.current;
    if (!node) return;

    let frameA: number | null = null;
    let frameB: number | null = null;

    const triggerSettle = () => {
      frameA = window.requestAnimationFrame(() => {
        frameB = window.requestAnimationFrame(() => {
          setSettledText(text);
        });
      });
    };

    if (typeof IntersectionObserver === "undefined") {
      triggerSettle();
      return () => {
        if (frameA !== null) window.cancelAnimationFrame(frameA);
        if (frameB !== null) window.cancelAnimationFrame(frameB);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            triggerSettle();
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.05 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      if (frameA !== null) window.cancelAnimationFrame(frameA);
      if (frameB !== null) window.cancelAnimationFrame(frameB);
    };
  }, [mode, reduced, text]);

  return (
    <Tag
      ref={rootRef as never}
      id={id}
      className={`e3-scatter e3-scatter--${mode}${settled ? " is-settled" : ""}${className ? ` ${className}` : ""}`}
    >
      <span className="sr-only">{text}</span>
      <span className="e3-scatter__flow" aria-hidden="true">
        {words.map((word, index) => {
          const [bx, by, br] = SCATTER_VECTORS[index % SCATTER_VECTORS.length];
          const wordStyle = {
            "--e3-wx": `${(bx * scale).toFixed(3)}em`,
            "--e3-wy": `${(by * scale).toFixed(3)}em`,
            "--e3-wr": `${(br * scale).toFixed(2)}deg`,
            "--e3-wi": index,
          } as CSSProperties;

          return (
            <span key={`${index}-${word}`} className="e3-scatter__chunk">
              <span className="e3-scatter__word" data-e3-scatter-word="" style={wordStyle}>
                {word}
              </span>
              {index < words.length - 1 ? " " : null}
            </span>
          );
        })}
      </span>
    </Tag>
  );
}
