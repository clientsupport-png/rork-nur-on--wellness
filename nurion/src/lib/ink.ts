import { gsap } from "@/lib/gsap";

/** How long a word takes to reach a new level, in seconds, however far away that level is. */
const SETTLE = 0.25;

export interface Ink {
  /**
   * `through`: how far the passage has been read, 0–1. `seen`: whether the passage is on screen; while
   * it is not, the words take their levels at once.
   */
  set: (through: number, seen: boolean) => void;
  kill: () => void;
}

/**
 * Words that take ink in turn as a passage is read.
 *
 * Each element's level is written as `--ink` on that element alone, and only when it has changed, so a
 * frame of scrolling restyles the one or two words that are turning and nothing around them. The levels
 * ease towards their targets on the shared clock, which is listened to only while something is moving.
 * The elements must have no element children: `--ink` is inherited.
 */
export function createInk(elements: readonly HTMLElement[], faint: number): Ink {
  const count = elements.length;
  const target = new Array<number>(count).fill(faint);
  const shown = new Array<number>(count).fill(faint);
  const pace = new Array<number>(count).fill(0);
  const written = new Array<string>(count).fill("");
  let running = false;

  const write = (index: number): void => {
    const value = shown[index].toFixed(3);
    if (value === written[index]) return;
    written[index] = value;
    elements[index].style.setProperty("--ink", value);
  };

  const step = (_time: number, delta: number): void => {
    // A long frame is not made up for in one stride.
    const seconds = Math.min(delta, 64) / 1000;
    let moving = false;
    for (let index = 0; index < count; index += 1) {
      const gap = target[index] - shown[index];
      if (gap === 0) continue;
      const reach = pace[index] * seconds;
      if (Math.abs(gap) <= reach) {
        shown[index] = target[index];
      } else {
        shown[index] += Math.sign(gap) * reach;
        moving = true;
      }
      write(index);
    }
    if (moving) return;
    running = false;
    gsap.ticker.remove(step);
  };

  return {
    set(through, seen) {
      const read = through * count;
      let moving = false;
      for (let index = 0; index < count; index += 1) {
        const next = Math.min(1, Math.max(faint, read - index));
        if (next === target[index]) continue;
        target[index] = next;
        if (seen) {
          pace[index] = Math.abs(next - shown[index]) / SETTLE;
          moving = true;
        } else {
          shown[index] = next;
          write(index);
        }
      }
      if (!moving || running) return;
      running = true;
      gsap.ticker.add(step);
    },
    kill() {
      running = false;
      gsap.ticker.remove(step);
      for (let index = 0; index < count; index += 1) {
        if (written[index] === "") continue;
        written[index] = "";
        elements[index].style.removeProperty("--ink");
      }
    },
  };
}
