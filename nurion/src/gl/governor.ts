/**
 * The water's governor: how fine a picture this device can draw without missing frames.
 *
 * It is told two things. `beat` is every frame the page's clock runs, which teaches it the display's own
 * interval: 16.7 ms on most screens, 8.3 ms at 120 Hz, 33 ms where the system has capped the page to save
 * power. `frame` is every frame the water was drawn straight after another, which is the pace it is judged
 * by. From those it decides one number, the resolution, and whether the device should be drawing at all.
 *
 * How it judges:
 *
 * - Against the display, not against sixty. A 120 Hz screen is held at 120 where the GPU can do it, and a
 *   page the system has capped at thirty is not mistaken for a device in trouble.
 * - At rest only. While the page moves, a late frame may be the page's own work, which a coarser picture
 *   does nothing for. A sample taken then can speak for the picture, never against it.
 * - By what is systematic. A GPU out of its depth misses frames one at a time and all the time. A page
 *   that hiccups is on time and then very late. Only the first pattern counts, and never from one sample.
 * - In one step. Late frames arrive at the pace the GPU can hold, so the sample says how far over it is,
 *   and the picture drops straight to the size that leaves it room rather than creeping down to the edge.
 * - A step has to pay. If frames are no more punctual after the picture was made coarser, the picture
 *   was not the cause: it is given back, and the lateness is left alone for a long while.
 * - Without see-sawing. A size that failed is not tried again until the device has been comfortable for a
 *   long while, and each further failure doubles that wait.
 * - Rate before detail, up to a point. A fast display is given up to half the pixels to hold its own
 *   rate. If that is not enough, the picture is given back and the water is drawn on every other frame,
 *   which leaves the page itself the display's full rate.
 *
 * Nothing here touches the DOM or three.js: `scripts/governor-sim.ts` runs this file against model devices.
 */

/** What one visit leaves for the next, so a device that has been measured does not start from the top. */
export interface Hint {
  /** The ratio it settled at, as a share of the finest. */
  share: number;
  /** The ratio that proved too much, as a share of the finest, or 0 if none did. */
  cap: number;
  /** It could not hold the display's own rate and was drawing every other frame. */
  half: boolean;
  /** The display it was measured on, in frames a second. */
  hz: number;
}

export interface GovernorOptions {
  /** The finest ratio worth drawing at: device pixels to a CSS pixel. */
  top: number;
  /** The coarsest ratio the picture survives. */
  floor: number;
  hint?: Hint | null;
  /** The picture should be drawn at this ratio from now on. */
  onRatio: (ratio: number) => void;
  /** Even the coarsest picture cannot be drawn at a pace worth watching. */
  onHopeless: () => void;
}

export interface Governor {
  /** The ratio to draw at. */
  readonly ratio: number;
  /** The display's interval in milliseconds, or 0 while it is not known yet. */
  readonly interval: number;
  /** Drawing every other frame of a fast display. */
  readonly half: boolean;
  /** A frame of the page's clock: `gap` milliseconds after the last, with or without the water drawn. */
  beat: (gap: number, drew: boolean) => void;
  /** The water was drawn `gap` milliseconds after it was last drawn. `moving`: the page was busy too. */
  frame: (gap: number, moving: boolean) => void;
  /** The water was last drawn `since` milliseconds ago: should it sit this frame out? */
  skips: (since: number) => boolean;
  /** The picture has just changed size or the stage was away: what was being measured no longer holds. */
  pause: () => void;
  /** The stage has changed shape and `top` with it. Returns the ratio to draw at. */
  fit: (top: number) => number;
  /** What to keep for the next visit, or null if too little has been seen. */
  remember: () => Hint | null;
}

/** What is being found out about a step down: whether the picture it cost bought anything. */
interface Trial {
  /** The ratio, the ceiling and the start of the run to go back to if it did not. */
  from: number;
  ceiling: number;
  run: number;
  /** How late frames were before the step, and in the samples since. */
  before: number;
  sum: number;
  seen: number;
}

/** Refresh rates displays are actually built at, and the caps systems put on a page. Fastest first. */
const RATES = [360, 240, 200, 165, 144, 120, 100, 90, 75, 60, 50, 40, 30, 24, 20];
/** Frames of the clock in one reading of the display's interval. */
const BEATS = 30;
/** At or above this interval there is only one rate worth holding. Below it, every other frame is one too. */
const SLOW = 12.5;
/** How long one sample of the pace lasts, in milliseconds. */
const SPAN = 640;
/** The share of the frame's time the picture is sized to fit, so the GPU has room for everything else. */
const ROOM = 0.85;
/** Clean samples before the picture is made finer. */
const CLIMB = 8;
/** Clean samples spent held back by an earlier failure before that failure is forgiven once. */
const FORGIVE = 90;
/** Time left out when the water first appears, and after the picture changes size, in milliseconds. */
const WARM = 400;
const SETTLE = 100;
/** How much trouble it takes to act: a sample plainly over counts two, one a little over counts one. */
const RELIEF = 4;
/** Samples at rest after a step down before it is asked whether the step paid. */
const PROOF = 3;
/** A step paid if lateness fell to this share of what it was. */
const KEEP = 0.6;

/**
 * The display interval a measured one stands for. Near a real rate, it is that rate. Otherwise it is the
 * next slower one: an interval believed shorter than it is makes every frame look late, and one believed
 * longer only makes the governor a little more patient.
 */
function snap(gap: number): number {
  for (let i = 0; i < RATES.length; i += 1) {
    const exact = 1000 / RATES[i];
    if (Math.abs(gap - exact) <= exact * 0.07) return exact;
  }
  for (let i = 0; i < RATES.length; i += 1) {
    const exact = 1000 / RATES[i];
    if (exact >= gap) return exact;
  }
  return gap;
}

function round(ratio: number): number {
  return Math.round(ratio * 100) / 100;
}

export function createGovernor(options: GovernorOptions): Governor {
  const { floor, onRatio, onHopeless } = options;
  const hint = options.hint ?? null;

  let top = options.top;
  let ratio = options.top;
  let interval = 0;
  let half = false;

  // The display's interval.
  const beats = new Float32Array(BEATS);
  let beatCount = 0;
  let beatDrawn = 0;
  /** A slower interval seen once, waiting for a second reading to agree. */
  let rising = 0;

  // The pace.
  const gaps = new Float32Array(128);
  let size = 38;
  let count = 0;
  let moved = 0;
  let span = 0;
  /** Milliseconds of drawing still to be left out of the sample. */
  let wait = WARM;
  /** Samples judged so far. */
  let judged = 0;

  // What the samples have added up to.
  let ceiling = Number.POSITIVE_INFINITY;
  let trouble = 0;
  /** The lateness of the samples that make up the present trouble. */
  let woe = 0;
  let woes = 0;
  let steady = 0;
  /** Clean samples spent held back by the ceiling. */
  let calm = 0;
  let forgive = FORGIVE;
  /** The ceiling was lifted to try again. */
  let probing = false;
  /** The finest ratio the present run of steps down began from, or 0 outside one. */
  let from = 0;
  /** The ratio that held before the last step up, or 0 if the present one was not reached by a step up. */
  let safe = 0;
  let trial: Trial | null = null;
  /** Samples at rest still to be passed over, after a step that did not pay, and how many the next costs. */
  let deaf = 0;
  let patience = FORGIVE;
  /** Clean samples while drawing every other frame, and how many it takes to try every frame again. */
  let quick = 0;
  let quickNeeded = FORGIVE;
  /** The ratio to go back to at every other frame if every frame turns out too much, or 0. */
  let resume = 0;
  let hopeless = 0;
  let done = false;
  let hinted = false;

  const fast = (): boolean => interval > 0 && interval < SLOW;
  /** The coarsest picture the present aim is worth: a fast display's own rate is not worth more than half the pixels. */
  const lowest = (): number => (fast() && !half ? Math.max(floor, round(top * 0.7)) : floor);

  const drop = (): void => {
    count = 0;
    moved = 0;
    span = 0;
  };

  /** A sample lasts about as long whatever the pace aimed for. */
  const resize = (): void => {
    const target = half ? interval * 2 : interval;
    size = Math.max(24, Math.min(96, Math.round(SPAN / target)));
  };

  const set = (next: number): void => {
    drop();
    wait = SETTLE;
    if (Math.abs(next - ratio) < 0.005) return;
    ratio = next;
    onRatio(next);
  };

  const forget = (): void => {
    trouble = 0;
    woe = 0;
    woes = 0;
    steady = 0;
    calm = 0;
    quick = 0;
    hopeless = 0;
  };

  /** The display's interval is known, or has changed. */
  const adopt = (next: number): void => {
    const slower = interval > 0 && next > interval;
    interval = next;
    if (!fast()) half = false;
    resize();
    drop();
    forget();
    trial = null;
    deaf = 0;
    resume = 0;
    from = 0;
    if (slower) {
      // There is more time for a frame than there was: what proved too much before may not be now.
      ceiling = Number.POSITIVE_INFINITY;
      probing = false;
      safe = 0;
    }
    if (judged > 0 || hint === null) return;

    // Nothing has been judged yet, so last visit's answer is the best guess there is. It holds only for
    // the display it was measured on.
    const same = Math.abs(1000 / next - hint.hz) <= hint.hz * 0.12;
    if (same) {
      hinted = true;
      half = hint.half && fast();
      resize();
      ceiling = hint.cap > 0 ? Math.max(floor, top * hint.cap) : Number.POSITIVE_INFINITY;
      set(round(Math.max(floor, Math.min(top, top * hint.share))));
    } else if (hinted) {
      hinted = false;
      half = false;
      resize();
      ceiling = Number.POSITIVE_INFINITY;
      set(top);
    }
  };

  /** Makes the picture coarser by as much as the sample says it is over, and remembers to ask if it helped. */
  const lower = (pace: number, before: number): void => {
    const failed = ratio;
    const held = safe;
    safe = 0;
    if (probing) {
      probing = false;
      forgive = Math.min(forgive * 2, FORGIVE * 16);
    }
    if (held > 0 && held < failed - 0.005) {
      // This size was a step up from one that held. That one is the answer, not a guess below it.
      ceiling = Math.min(ceiling, failed);
      set(Math.max(lowest(), held));
      return;
    }
    // The GPU's time follows the number of pixels, which is the square of the ratio.
    const over = Math.max(pace, 1);
    const next = Math.max(lowest(), round(failed * Math.max(0.6, Math.min(0.92, Math.sqrt(ROOM / over)))));
    trial = { from: failed, ceiling, run: from, before, sum: 0, seen: 0 };
    // By the same sum, the size that would only just have fitted. Nothing above it is worth trying soon.
    ceiling = Math.min(ceiling, Math.max(next, failed * Math.sqrt(1 / over)));
    from = Math.max(from, failed);
    set(next);
  };

  /** Asks whether the last step down paid. If not, takes it back and says so. */
  const settle = (): boolean => {
    const asked = trial;
    trial = null;
    if (asked === null) return true;
    if (asked.seen > 0 && asked.sum / asked.seen <= asked.before * KEEP) return true;
    // Frames are as late as they were, so the picture was not what made them late.
    ceiling = asked.ceiling;
    from = asked.run;
    safe = 0;
    deaf = patience;
    patience = Math.min(patience * 2, FORGIVE * 16);
    forget();
    set(asked.from);
    return false;
  };

  /** Half the pixels were not enough for the display's own rate: the picture back, on every other frame. */
  const fallBack = (): void => {
    const back = resume > 0 ? resume : from > 0 ? from : ratio;
    // An attempt at every frame that failed makes the next one wait twice as long.
    if (resume > 0) quickNeeded = Math.min(quickNeeded * 2, FORGIVE * 16);
    half = true;
    resize();
    resume = 0;
    from = 0;
    safe = 0;
    trial = null;
    probing = false;
    ceiling = Number.POSITIVE_INFINITY;
    forget();
    set(Math.max(floor, Math.min(top, back)));
  };

  const judge = (): void => {
    const target = half ? interval * 2 : interval;
    const limit = target * 3;
    const sample = gaps.subarray(0, count);
    sample.sort();
    const kept = count - Math.ceil(count * 0.1);
    let sum = 0;
    let whole = 0;
    let late = 0;
    let long = 0;
    for (let i = 0; i < count; i += 1) {
      const gap = sample[i];
      if (i < kept) {
        whole += gap;
        sum += Math.min(gap, limit);
      }
      if (gap > target + interval * 0.5) late += 1;
      if (gap > target + interval * 1.5) long += 1;
    }
    /** The pace of all but the latest tenth, as a multiple of the one aimed for. 1 is on time. */
    const pace = sum / kept / target;
    const mean = whole / kept;
    const still = moved <= count * 0.1;
    const allowed = Math.max(1, Math.floor(count * 0.03));
    const clean = late <= allowed && pace <= 1.04;
    /** Late by one frame at a time, which is how a GPU a little over is late. A busy page is late by several. */
    const single = long * 4 <= late;
    const over = still && (late * 2 > count || (single && late > count * 0.2));
    const slight = still && !over && single && late > allowed;
    const lateness = late / count + Math.max(0, mean / target - 1);
    drop();
    judged += 1;

    const hearing = deaf === 0;
    if (still && deaf > 0) deaf -= 1;

    if (trial !== null && still) {
      trial.sum += lateness;
      trial.seen += 1;
      if (trial.seen >= PROOF && !settle()) return;
    }

    if (over || slight) {
      // One such sample puts off the next step up. It takes several to end a long quiet spell.
      steady = 0;
      const stuck = trial === null && ratio <= lowest() + 0.005 && !(fast() && !half);
      if (!hearing || stuck) {
        // Nothing left to try. If the pace is not worth watching either, say so, once.
        if (over && mean > Math.max(40, interval * 2.4)) {
          hopeless += 1;
          if (hopeless >= 3 && !done) {
            done = true;
            onHopeless();
          }
        }
        return;
      }
      woe += lateness;
      woes += 1;
      trouble += over ? 2 : 1;
      if (trouble < RELIEF) return;
      const before = woe / woes;
      trouble = 0;
      woe = 0;
      woes = 0;
      calm = 0;
      quick = 0;
      // A step that has not been shown to pay is not followed by another.
      if (trial !== null && !settle()) return;
      if (ratio > lowest() + 0.005) lower(pace, before);
      else if (fast() && !half) fallBack();
      return;
    }

    // A sample that is neither clean nor a pattern says nothing either way.
    if (!clean) return;

    trouble = 0;
    woe = 0;
    woes = 0;
    hopeless = 0;

    if (half) {
      quick += 1;
      if (quick >= quickNeeded && ratio >= top * 0.9 - 0.005) {
        // A long quiet spell on every other frame with nearly the whole picture: whatever made the display's
        // own rate too much may have passed. Try it again from the coarsest picture it is worth.
        resume = ratio;
        half = false;
        resize();
        forget();
        safe = 0;
        from = 0;
        trial = null;
        set(lowest());
        return;
      }
    }

    if (ratio >= top - 0.005) {
      steady = 0;
      calm = 0;
      probing = false;
      return;
    }
    steady += 1;
    const next = Math.min(top, round(ratio * 1.12));
    if (next > ceiling * 0.9) {
      // The next size up is one that failed. Hold here, and forgive it once after a long quiet spell.
      steady = 0;
      calm += 1;
      if (calm >= forgive) {
        calm = 0;
        ceiling = Number.POSITIVE_INFINITY;
        probing = true;
      }
      return;
    }
    if (steady >= CLIMB) {
      steady = 0;
      safe = ratio;
      trial = null;
      from = 0;
      resume = 0;
      set(next);
    }
  };

  return {
    get ratio() {
      return ratio;
    },
    get interval() {
      return interval;
    },
    get half() {
      return half;
    },

    beat(gap, drew) {
      // A tab that was away, or two callbacks in one frame, says nothing about the display.
      if (!(gap > 2 && gap < 120)) return;
      beats[beatCount] = gap;
      beatCount += 1;
      if (drew) beatDrawn += 1;
      if (beatCount < BEATS) return;

      const free = beatDrawn <= BEATS * 0.1;
      /** Enough frames without the water for the short ones among them to be the display's own. */
      const heard = BEATS - beatDrawn > BEATS * 0.25;
      beats.sort();
      // With the water idle, a quarter of the way up: a busy page stretches the long frames, never the
      // short ones. With the water drawn, the middle: frames that mostly come sooner than the display was
      // thought able to are proof that it can, and a few that do are only catching up.
      const seen = snap(beats[Math.floor(BEATS * (free || interval === 0 ? 0.25 : 0.5))]);
      beatCount = 0;
      beatDrawn = 0;

      if (interval === 0) {
        // A first reading taken with the water being drawn may be the water's pace and not the display's,
        // and believing it would make a struggling device look punctual. Sixty is assumed instead: frames
        // without the water can say the display is slower, and any frames can say it is faster.
        adopt(heard ? seen : Math.min(seen, 1000 / 60));
      } else if (seen < interval * 0.9) {
        rising = 0;
        adopt(seen);
      } else if (free && seen > interval * 1.1) {
        // Slower, with the water not being drawn, so it is not the water holding the display back: the
        // window moved to another screen, or the system began saving power. Believed on a second reading.
        if (rising > 0 && Math.abs(seen - rising) <= rising * 0.07) {
          rising = 0;
          adopt(seen);
        } else {
          rising = seen;
        }
      } else if (seen <= interval * 1.1) {
        // The display kept the rate it is believed to have. Frames that came slower with the water drawn
        // say nothing either way: the water may be what held them.
        rising = 0;
      }
    },

    frame(gap, moving) {
      if (interval === 0 || !(gap > 0)) return;
      if (wait > 0) {
        wait -= gap;
        return;
      }
      // A gap of seconds is a pause, not a pace, but it is still a very late frame.
      const value = Math.min(gap, 1000);
      gaps[count] = value;
      count += 1;
      span += value;
      if (moving) moved += 1;
      // A device far out of its depth draws a handful of frames in the time a sample is meant to last.
      if (count >= size || (span >= SPAN * 2 && count >= 4)) judge();
    },

    skips(since) {
      return half && since < interval * 1.5;
    },

    pause() {
      drop();
      wait = SETTLE;
    },

    fit(next) {
      // A picture that was never made coarser goes to the finest the new shape allows. One that was stays
      // where it is: a smaller stage may afford more, but that is for the samples to say.
      const held = ratio < top - 0.005 || Number.isFinite(ceiling);
      top = next;
      ratio = Math.max(Math.min(floor, top), held ? Math.min(top, ratio) : top);
      safe = 0;
      trial = null;
      drop();
      wait = SETTLE;
      return ratio;
    },

    remember() {
      if (interval === 0 || judged < 3) return null;
      // A step that has not been shown to pay is not what the device was found able to do.
      const settled = resume > 0 ? resume : trial !== null ? trial.from : ratio;
      const limit = trial !== null ? trial.ceiling : ceiling;
      return {
        share: Math.round((settled / top) * 1000) / 1000,
        cap: Number.isFinite(limit) ? Math.round((limit / top) * 1000) / 1000 : 0,
        half: half || resume > 0,
        hz: Math.round(1000 / interval),
      };
    },
  };
}
