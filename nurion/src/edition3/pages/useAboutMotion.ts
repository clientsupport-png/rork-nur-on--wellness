import { useLayoutEffect, useRef } from "react";
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/env";
import { page } from "@/scroll/page";

function easeBetween(value: number, start: number, end: number) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

/** Each beat follows document scroll, without timers, one-shot triggers or React renders per frame. */
export function useAboutMotion() {
  const root = useRef<HTMLDivElement>(null);
  const reduce = useMediaQuery(REDUCED_MOTION_QUERY);
  const short = useMediaQuery("(max-height: 520px)");

  useLayoutEffect(() => {
    const container = root.current;
    if (!container || reduce || short) return;

    const hero = container.querySelector<HTMLElement>("[data-about-backdrop='hero']");
    const ethosDeck = container.querySelector<HTMLElement>("[data-about-ethos-deck]");
    const saiseiSheet = container.querySelector<HTMLElement>("[data-about-saisei-sheet]");
    let saiseiTop = 0;
    let lastOverlap = "";
    const scenes = Array.from(container.querySelectorAll<HTMLElement>("[data-about-motion]"), (node) => ({
      node,
      kind: node.dataset.aboutMotion,
      // The portrait itself translates; its list item is the stable position on the page.
      measureNode: node.dataset.aboutMotion === "portrait" ? node.parentElement ?? node : node,
      index: Number(node.dataset.aboutIndex ?? 0),
      words: Array.from(node.querySelectorAll<HTMLElement>("[data-about-word]")),
      top: 0,
      last: "",
    }));
    const stop = page.follow({
      measure() {
        for (const scene of scenes) scene.top = scene.measureNode.getBoundingClientRect().top + page.y;
        if (saiseiSheet) saiseiTop = saiseiSheet.getBoundingClientRect().top + page.y;
      },
      frame(y) {
        if (ethosDeck && saiseiSheet) {
          const vh = Math.max(1, page.height);
          const overlap = easeBetween((y + vh - saiseiTop) / vh, 0, 1);
          const overlapKey = overlap.toFixed(3);
          if (overlapKey !== lastOverlap) {
            lastOverlap = overlapKey;
            ethosDeck.style.setProperty("--about-overlap", overlapKey);
          }
        }
        for (const scene of scenes) {
          const relative = (y - scene.top) / Math.max(1, page.height);
          const { node, kind, index, words } = scene;
          let progress: number;
          if (kind === "hero") {
            progress = easeBetween(relative, 0, 1);
          } else if (kind === "founder-title") {
            progress = easeBetween(relative, -0.84, -0.47);
          } else if (kind === "portrait") {
            const delay = page.width >= 760 ? index * 0.07 : 0;
            progress = easeBetween(relative, -0.96 + delay, -0.56 + delay);
          } else {
            progress = easeBetween(relative, -0.86, -0.16);
          }
          const key = progress.toFixed(3);
          if (scene.last === key) continue;
          scene.last = key;
          (kind === "hero" ? hero : node)?.style.setProperty("--about-progress", key);
          words.forEach((word, i) => {
            const offset = i * 0.092;
            const assembled = easeBetween(progress, offset, 0.63 + offset);
            word.style.setProperty("--about-word-spread", (1 - assembled).toFixed(3));
          });
        }
      },
    });
    return () => {
      stop();
      hero?.style.removeProperty("--about-progress");
      ethosDeck?.style.removeProperty("--about-overlap");
      for (const { node, words } of scenes) {
        node.style.removeProperty("--about-progress");
        words.forEach((word) => word.style.removeProperty("--about-word-spread"));
      }
    };
  }, [reduce, short]);

  return root;
}
