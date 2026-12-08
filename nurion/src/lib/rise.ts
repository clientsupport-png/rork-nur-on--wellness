import { gsap } from "@/lib/gsap";

export interface RiseOptions {
  /** How far below its mask a line starts, in percent of its own height. */
  from: number;
  /** Seconds each line takes to rise. */
  duration: number;
  /** Seconds between one line setting off and the next. */
  stagger: number;
  /** Seconds before the first line moves. */
  delay: number;
  paused: boolean;
}

const ease = gsap.parseEase("nurion.out");

/**
 * Raises lines of text through their masks, one after another.
 *
 * One tween moves one number, and every line is placed from it by arithmetic. Nothing is ever read
 * back from the lines, so setting a reveal up costs no style or layout work however many there are,
 * and a line is written to only while its own place is changing. A line is lifted onto its own layer
 * for exactly as long as it moves.
 *
 * The tween plays, reverses and seeks like any other. Killing it leaves the lines where they stand.
 */
export function rise(lines: readonly HTMLElement[], options: RiseOptions): gsap.core.Tween {
  const { from, duration, stagger, delay, paused } = options;
  // SplitText empties and reuses its lines array before reverting the old tween. Keep this tween's
  // own elements so its final render never reads an emptied list or touches the next split's lines.
  const targets = Array.from(lines);
  const count = targets.length;
  const total = duration + stagger * Math.max(0, count - 1);
  /** What each line was last given: its offset in thousandths of a percent, and whether it was moving. */
  const shown = new Array<number>(count).fill(Number.NaN);
  const moving = new Array<boolean>(count).fill(false);

  const place = (time: number): void => {
    for (let i = 0; i < count; i += 1) {
      const local = Math.min(1, Math.max(0, (time - i * stagger) / duration));
      const offset = local >= 1 ? 0 : Math.round(from * (1 - ease(local)) * 1000);
      const active = local > 0 && local < 1;
      if (offset === shown[i] && active === moving[i]) continue;
      shown[i] = offset;
      moving[i] = active;
      const style = targets[i].style;
      if (local >= 1) style.transform = "translate(0, 0)";
      else if (active) style.transform = `translate3d(0, ${offset / 1000}%, 0)`;
      else style.transform = `translate(0, ${offset / 1000}%)`;
    }
  };

  // Placed by the setter rather than by a callback, so the lines follow however the tween is moved.
  let now = 0;
  const playhead = {
    get time(): number {
      return now;
    },
    set time(value: number) {
      now = value;
      place(value);
    },
  };
  place(0);

  return gsap.to(playhead, { time: total, duration: total, ease: "none", delay, paused });
}
