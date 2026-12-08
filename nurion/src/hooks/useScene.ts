import { useLayoutEffect, useRef, type RefObject } from "react";

import { page } from "@/scroll/page";

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * `t`: how far the page has travelled through the scene while its frame is pinned, 0–1.
 * `enter`: how far the frame has come onto the screen, 0–1. `leave`: how far it has gone off the top, 0–1.
 */
export type SceneUpdate = (t: number, enter: number, leave: number) => void;

/**
 * Follows the page through a scene: a tall section whose `[data-frame]` child stays pinned while the
 * section scrolls behind it. The numbers come from the same clock and the same measurements as the
 * water stage's, so the words and the picture keep the same time.
 *
 * The scene is measured when the page changes shape, never while it scrolls. `onUpdate` runs only when
 * one of its three numbers has changed: write styles and data attributes in it, read nothing from the
 * layout, and set React state only when a discrete step changes.
 */
export function useScene(ref: RefObject<HTMLElement | null>, onUpdate: SceneUpdate): void {
  const callback = useRef(onUpdate);
  callback.current = onUpdate;

  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) return undefined;
    const frame = element.querySelector<HTMLElement>("[data-frame]");

    // In document coordinates.
    let top = 0;
    let height = 0;
    let frameHeight = 0;
    let t = -1;
    let enter = -1;
    let leave = -1;

    return page.follow({
      measure() {
        const rect = element.getBoundingClientRect();
        top = rect.top + page.y;
        height = rect.height;
        frameHeight = frame === null ? 0 : frame.getBoundingClientRect().height;
      },
      frame(y) {
        const screen = Math.max(1, frameHeight > 0 ? frameHeight : page.height);
        const above = top - y;
        const travel = Math.max(1, height - screen);
        const nextT = clamp01(-above / travel);
        const nextEnter = clamp01(1 - above / screen);
        const nextLeave = clamp01((screen - above - height) / screen);
        if (nextT === t && nextEnter === enter && nextLeave === leave) return;
        t = nextT;
        enter = nextEnter;
        leave = nextLeave;
        callback.current(nextT, nextEnter, nextLeave);
      },
    });
  }, [ref]);
}
