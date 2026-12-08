/**
 * Runs the water's governor (src/gl/governor.ts) against model devices and checks what it does.
 *
 *   bun scripts/governor-sim.ts          every case, one line each
 *   bun scripts/governor-sim.ts --trace  also every change of resolution, with its time
 *
 * The model: a display with a fixed refresh rate, a GPU whose time for one frame of water follows the
 * number of pixels, and a page whose own work makes a frame late now and then. A GPU with more work than
 * fits in the display's interval holds the next frame back by whole intervals, which is what a browser's
 * compositor does, and a frame the water sits out costs it nothing. The loop is the stage's own: one tick
 * of the page's clock at a time. None of this measures a real device: it checks the governor's reasoning.
 */
import { createGovernor, type Hint } from "../src/gl/governor";

interface Phase {
  seconds: number;
  /** The water is in view and drawn every frame. */
  drawn?: boolean;
  /** The page is scrolling or otherwise busy. */
  moving?: boolean;
  /** The chance that the page's own work makes a frame late, and by how many intervals at most. */
  jank?: number;
  jankMax?: number;
  /** The display's rate from here on. */
  hz?: number;
  /** The GPU's time for the water at the finest ratio, in milliseconds, from here on. */
  cost?: number;
}

interface Case {
  name: string;
  hz: number;
  cost: number;
  /** GPU time that does not shrink with the picture. */
  fixed?: number;
  top?: number;
  floor?: number;
  hint?: Hint;
  phases: Phase[];
  expect: (result: Result) => string[];
}

interface Result {
  ratio: number;
  half: boolean;
  failed: boolean;
  interval: number;
  changes: { at: number; ratio: number }[];
  /** The share of frames the GPU held back while the water was in view: over the visit, and in its last minute. */
  late: number;
  lateAtEnd: number;
  /** Seconds until the first and the last change of resolution. */
  firstAt: number;
  settledAt: number;
  remembered: Hint | null;
}

function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function run(test: Case, seed: number): Result {
  const top = test.top ?? 1.5;
  const floor = test.floor ?? 0.6;
  const chance = random(seed);
  const changes: Result["changes"] = [];
  let failed = false;
  let now = 0;

  const governor = createGovernor({
    top,
    floor,
    hint: test.hint ?? null,
    onRatio: (ratio) => changes.push({ at: now / 1000, ratio }),
    onHopeless: () => {
      failed = true;
    },
  });

  const total = test.phases.reduce((sum, phase) => sum + phase.seconds, 0) * 1000;
  const fixed = test.fixed ?? 0;
  let hz = test.hz;
  let cost = test.cost;
  /** GPU work not yet finished, in milliseconds. */
  let backlog = 0;
  let lastTick = -1;
  let lastDraw = -1;
  /** The tick before this one wanted the water too, so this one's gap is a pace. */
  let chained = false;
  let ticks = 0;
  let held = 0;
  let endTicks = 0;
  let endHeld = 0;

  for (const phase of test.phases) {
    hz = phase.hz ?? hz;
    cost = phase.cost ?? cost;
    const until = now + phase.seconds * 1000;
    const interval = 1000 / hz;
    while (now < until && !failed) {
      const wants = phase.drawn ?? false;
      const since = lastDraw < 0 ? Number.POSITIVE_INFINITY : now - lastDraw;
      const draws = wants && !governor.skips(since);
      governor.beat(lastTick < 0 ? interval : now - lastTick, draws);
      if (draws && chained) governor.frame(since, phase.moving ?? false);
      chained = wants;
      if (draws) lastDraw = now;

      const share = governor.ratio / top;
      if (draws) backlog += fixed + cost * share * share;
      let frames = Math.max(1, Math.floor(backlog / interval + 1e-9));
      const late = frames > 1;
      // The page's own work holds the next tick back too, and the GPU catches up meanwhile.
      if (chance() < (phase.jank ?? 0)) frames += 1 + Math.floor(chance() * (phase.jankMax ?? 2));
      backlog = Math.max(0, backlog - frames * interval);
      lastTick = now;
      now += frames * interval;

      if (wants) {
        ticks += 1;
        if (late) held += 1;
        if (now > total - 60000) {
          endTicks += 1;
          if (late) endHeld += 1;
        }
      }
    }
  }

  return {
    ratio: governor.ratio,
    half: governor.half,
    failed,
    interval: governor.interval,
    changes,
    late: ticks === 0 ? 0 : held / ticks,
    lateAtEnd: endTicks === 0 ? 0 : endHeld / endTicks,
    firstAt: changes.length === 0 ? 0 : changes[0].at,
    settledAt: changes.length === 0 ? 0 : changes[changes.length - 1].at,
    remembered: governor.remember(),
  };
}

const LOADER: Phase = { seconds: 1.6, jank: 0.45, jankMax: 6 };
const rest = (seconds: number, extra: Partial<Phase> = {}): Phase => ({ seconds, drawn: true, jank: 0.02, ...extra });
const scroll = (seconds: number, jank = 0.15, extra: Partial<Phase> = {}): Phase => ({
  seconds,
  drawn: true,
  moving: true,
  jank,
  ...extra,
});
/** A visit: the hero at rest, then reading and scrolling in turns. */
function visit(minutes: number, scrollJank = 0.15): Phase[] {
  const phases: Phase[] = [LOADER, rest(4)];
  for (let spent = 0; spent < minutes * 60; spent += 14) {
    phases.push(scroll(3, scrollJank), rest(6), { seconds: 2, moving: true, jank: scrollJank }, rest(3));
  }
  return phases;
}

const within = (value: number, low: number, high: number): boolean => value >= low - 1e-6 && value <= high + 1e-6;
const check = (ok: boolean, message: string): string[] => (ok ? [] : [message]);
const percent = (share: number): string => `${(share * 100).toFixed(1)}%`;
/** Frames held back by the GPU are few over the visit and in its last minute. */
const smooth = (r: Result, most = 0.02): string[] => [
  ...check(r.late < most, `late over the visit ${percent(r.late)}`),
  ...check(r.lateAtEnd < 0.02, `late in the last minute ${percent(r.lateAtEnd)}`),
];
/** Changes of resolution in the first `seconds`. */
const early = (r: Result, seconds: number): number => r.changes.filter((change) => change.at < seconds).length;

// A size that failed is tried again after a long quiet spell, and the wait doubles each time it fails. A
// visit of five minutes has room for two such tries, each a step up and a step back, and may end inside one.
// The two devices that end up on every other frame are allowed more late frames over the visit: finding
// that out takes a dozen seconds, and a try at a finer picture holds the whole page to sixty while it lasts.
const cases: Case[] = [
  {
    name: "60 Hz, GPU with room to spare",
    hz: 60,
    cost: 9,
    phases: visit(5),
    expect: (r) => [
      ...check(r.changes.length === 0, "changed resolution"),
      ...check(r.ratio === 1.5, "left the finest picture"),
      ...check(Math.abs(r.interval - 16.667) < 0.1, `interval ${r.interval}`),
    ],
  },
  {
    name: "60 Hz, GPU half as fast as the finest picture needs",
    hz: 60,
    cost: 25,
    phases: visit(5),
    expect: (r) => [
      ...check(within(r.ratio, 1.0, 1.3), `ratio ${r.ratio}`),
      ...check(r.firstAt < 6, `first change at ${r.firstAt.toFixed(1)}s`),
      ...check(early(r, 30) === 1, `${early(r, 30)} changes in the first half minute`),
      ...check(r.changes.length <= 5, `${r.changes.length} changes`),
      ...smooth(r),
      ...check(!r.failed, "gave up"),
    ],
  },
  {
    name: "60 Hz, GPU a little over (1.11x)",
    hz: 60,
    cost: 18.5,
    phases: visit(5),
    expect: (r) => [
      ...check(within(r.ratio, 1.2, 1.5), `ratio ${r.ratio}`),
      ...check(early(r, 30) === 1, `${early(r, 30)} changes in the first half minute`),
      ...check(r.changes.length <= 5, `${r.changes.length} changes`),
      ...smooth(r),
    ],
  },
  {
    name: "60 Hz, GPU far over (4.8x)",
    hz: 60,
    cost: 80,
    phases: visit(5),
    expect: (r) => [
      ...check(within(r.ratio, 0.6, 0.72), `ratio ${r.ratio}`),
      ...check(early(r, 30) <= 2, `${early(r, 30)} changes in the first half minute`),
      ...check(r.changes.length <= 6, `${r.changes.length} changes`),
      ...smooth(r),
      ...check(!r.failed, "gave up"),
    ],
  },
  {
    name: "60 Hz, part of the GPU's time does not shrink with the picture",
    hz: 60,
    cost: 20,
    fixed: 5,
    phases: visit(5),
    expect: (r) => [...smooth(r), ...check(r.changes.length <= 6, `${r.changes.length} changes`), ...check(r.ratio >= 0.95, `ratio ${r.ratio}`)],
  },
  {
    name: "60 Hz, hopeless GPU",
    hz: 60,
    cost: 400,
    phases: visit(1),
    expect: (r) => check(r.failed, "did not give up"),
  },
  {
    name: "60 Hz, GPU fine, page late on a third of the frames it scrolls",
    hz: 60,
    cost: 9,
    phases: visit(5, 0.33),
    expect: (r) => [...check(r.changes.length === 0, `${r.changes.length} changes`), ...check(r.ratio === 1.5, `ratio ${r.ratio}`)],
  },
  {
    name: "60 Hz, GPU fine, page late on nine frames in ten it scrolls",
    hz: 60,
    cost: 9,
    phases: visit(3, 0.9),
    expect: (r) => [...check(r.changes.length === 0, `${r.changes.length} changes`), ...check(r.ratio === 1.5, `ratio ${r.ratio}`)],
  },
  {
    name: "60 Hz, GPU fine, hiccups at rest (one frame in twelve)",
    hz: 60,
    cost: 9,
    phases: [LOADER, rest(240, { jank: 0.08, jankMax: 5 })],
    expect: (r) => [...check(r.changes.length === 0, `${r.changes.length} changes`)],
  },
  {
    name: "capped at 30 by the system",
    hz: 30,
    cost: 9,
    phases: visit(3),
    // A loader that hitches on nearly every frame can leave too few clean ones to hear a display this slow.
    // Sixty is assumed then, which costs one step down that is taken back.
    expect: (r) => [
      ...check(r.changes.length <= 2, `${r.changes.length} changes`),
      ...check(r.ratio === 1.5, `ratio ${r.ratio}`),
      ...check(!r.failed, "gave up"),
      ...check(Math.abs(r.interval - 33.333) < 0.1, `interval ${r.interval}`),
    ],
  },
  {
    name: "60 Hz, capped at 30 by the system part way through, with the water in view",
    hz: 60,
    cost: 9,
    phases: [LOADER, rest(10), rest(40, { hz: 30 }), { seconds: 3, hz: 30 }, rest(60)],
    expect: (r) => [
      ...check(r.ratio === 1.5, `ratio ${r.ratio}`),
      ...check(r.changes.length <= 2, `${r.changes.length} changes`),
      ...check(!r.failed, "gave up"),
      ...check(Math.abs(r.interval - 33.333) < 0.1, `interval ${r.interval}`),
    ],
  },
  {
    name: "120 Hz, GPU with room to spare",
    hz: 120,
    cost: 5,
    phases: visit(5),
    expect: (r) => [
      ...check(r.changes.length === 0, `${r.changes.length} changes`),
      ...check(!r.half, "fell back to every other frame"),
      ...check(Math.abs(r.interval - 8.333) < 0.1, `interval ${r.interval}`),
    ],
  },
  {
    name: "120 Hz, GPU that holds 120 with three quarters of the pixels",
    hz: 120,
    cost: 11,
    phases: visit(5),
    expect: (r) => [
      ...check(within(r.ratio, 1.05, 1.4), `ratio ${r.ratio}`),
      ...check(!r.half, "fell back to every other frame"),
      ...check(early(r, 30) === 1, `${early(r, 30)} changes in the first half minute`),
      ...check(r.changes.length <= 5, `${r.changes.length} changes`),
      ...smooth(r),
    ],
  },
  {
    name: "120 Hz, GPU that cannot hold 120 with half the pixels, and nearly holds 60 at the finest",
    hz: 120,
    cost: 21,
    phases: visit(5),
    expect: (r) => [
      ...check(r.half, "kept chasing 120"),
      ...check(within(r.ratio, 1.1, 1.4), `ratio ${r.ratio}`),
      ...check(early(r, 30) <= 3, `${early(r, 30)} changes in the first half minute`),
      ...check(r.changes.length <= 7, `${r.changes.length} changes`),
      ...smooth(r, 0.035),
    ],
  },
  {
    name: "120 Hz, GPU that cannot hold 120 and needs a coarser picture for 60",
    hz: 120,
    cost: 26,
    phases: visit(5),
    expect: (r) => [
      ...check(r.half, "kept chasing 120"),
      ...check(within(r.ratio, 0.95, 1.26), `ratio ${r.ratio}`),
      ...check(early(r, 30) <= 3, `${early(r, 30)} changes in the first half minute`),
      ...check(r.changes.length <= 7, `${r.changes.length} changes`),
      ...smooth(r, 0.035),
      ...check(!r.failed, "gave up"),
    ],
  },
  {
    name: "144 Hz, GPU with room to spare",
    hz: 144,
    cost: 4,
    phases: visit(3),
    expect: (r) => [...check(r.changes.length === 0, `${r.changes.length} changes`), ...check(Math.abs(r.interval - 6.944) < 0.1, `interval ${r.interval}`)],
  },
  {
    name: "90 Hz, GPU a third over",
    hz: 90,
    cost: 15,
    phases: visit(5),
    expect: (r) => [...check(within(r.ratio, 1.05, 1.37), `ratio ${r.ratio}`), ...check(!r.half, "fell back to every other frame"), ...smooth(r)],
  },
  {
    name: "120 Hz display that drops to 60 for a while with the water drawn, GPU fine",
    hz: 120,
    cost: 4,
    phases: [LOADER, rest(10), rest(30, { hz: 60 }), rest(120, { hz: 120 })],
    expect: (r) => [
      ...check(r.ratio === 1.5, `ratio ${r.ratio}`),
      ...check(!r.half, "still drawing every other frame"),
      ...check(r.changes.length <= 4, `${r.changes.length} changes`),
      ...check(!r.failed, "gave up"),
    ],
  },
  {
    name: "window moved from a 120 Hz screen to a 60 Hz one, water out of view",
    hz: 120,
    cost: 9,
    phases: [LOADER, rest(8), { seconds: 3, hz: 60 }, rest(60)],
    expect: (r) => [
      ...check(Math.abs(r.interval - 16.667) < 0.1, `interval ${r.interval}`),
      ...check(r.ratio === 1.5, `ratio ${r.ratio}`),
      ...check(!r.half, "fell back to every other frame"),
    ],
  },
  {
    name: "60 Hz, GPU busy with something else for a minute, then free again",
    hz: 60,
    cost: 9,
    phases: [LOADER, rest(20), rest(60, { cost: 25 }), rest(300, { cost: 9 })],
    expect: (r) => [
      ...check(r.ratio === 1.5, `did not return to the finest: ${r.ratio}`),
      ...check(r.changes.some((change) => change.ratio < 1.3), "never stepped down"),
      ...check(r.changes.length <= 9, `${r.changes.length} changes`),
    ],
  },
  {
    name: "120 Hz, GPU busy with something else for a minute, then free again",
    hz: 120,
    cost: 5,
    phases: [LOADER, rest(20), rest(60, { cost: 21 }), rest(400, { cost: 5 })],
    expect: (r) => [
      ...check(r.ratio === 1.5, `did not return to the finest: ${r.ratio}`),
      ...check(!r.half, "still drawing every other frame"),
      ...check(r.changes.length <= 12, `${r.changes.length} changes`),
      ...check(r.lateAtEnd < 0.02, `late in the last minute ${percent(r.lateAtEnd)}`),
    ],
  },
  {
    name: "60 Hz, a second visit to the half-as-fast GPU, with what the first one learned",
    hz: 60,
    cost: 25,
    hint: { share: 0.767, cap: 0.833, half: false, hz: 60 },
    phases: visit(5),
    expect: (r) => [
      ...check(r.firstAt < 2, `first change at ${r.firstAt.toFixed(1)}s`),
      ...check(early(r, 30) === 1, `${early(r, 30)} changes in the first half minute`),
      ...check(r.changes.length <= 5, `${r.changes.length} changes`),
      ...check(within(r.ratio, 1.0, 1.3), `ratio ${r.ratio}`),
      ...smooth(r),
    ],
  },
  {
    name: "60 Hz, a hint learned on a 120 Hz screen is not used",
    hz: 60,
    cost: 9,
    hint: { share: 0.7, cap: 0.8, half: true, hz: 120 },
    phases: visit(2),
    expect: (r) => [...check(r.changes.length === 0, `${r.changes.length} changes`), ...check(r.ratio === 1.5, `ratio ${r.ratio}`)],
  },
  {
    name: "60 Hz, a stale hint that was too cautious is climbed out of",
    hz: 60,
    cost: 9,
    hint: { share: 0.7, cap: 0, half: false, hz: 60 },
    phases: [LOADER, rest(120)],
    expect: (r) => [...check(r.ratio === 1.5, `ratio ${r.ratio}`)],
  },
  // The stage holds its first frame back until the display's rate is known. These two are what happens if
  // it could not: the water is drawn from the first frame on, so the first reading is of the water's pace.
  {
    name: "60 Hz, GPU three times over, the water drawn from the very first frame and never out of view",
    hz: 60,
    cost: 50,
    phases: [rest(180)],
    expect: (r) => [
      ...check(Math.abs(r.interval - 16.667) < 0.1, `interval ${r.interval}`),
      ...check(!r.failed, "gave up"),
      ...check(r.changes.length > 0 && r.firstAt < 8, `first change at ${r.firstAt.toFixed(1)}s`),
      ...check(within(r.ratio, 0.6, 0.9), `ratio ${r.ratio}`),
      ...check(r.lateAtEnd < 0.02, `late in the last minute ${percent(r.lateAtEnd)}`),
    ],
  },
  {
    name: "capped at 30 by the system, the water drawn from the very first frame",
    hz: 30,
    cost: 9,
    phases: [rest(60), { seconds: 6, moving: true, jank: 0.15 }, rest(60)],
    expect: (r) => [
      ...check(!r.failed, "gave up"),
      ...check(r.ratio === 1.5, `ratio ${r.ratio}`),
      ...check(r.changes.length <= 2, `${r.changes.length} changes`),
      ...check(Math.abs(r.interval - 33.333) < 0.1, `interval ${r.interval}`),
    ],
  },
  {
    name: "software floor: nothing below the top to step to, pace acceptable",
    hz: 60,
    cost: 20,
    top: 0.6,
    phases: visit(2),
    expect: (r) => [...check(!r.failed, "gave up"), ...check(r.changes.length === 0, `${r.changes.length} changes`)],
  },
];

const trace = process.argv.includes("--trace");
let wrong = 0;
for (const test of cases) {
  const problems: string[] = [];
  let shown: Result | null = null;
  // The page's lateness is drawn from a seeded generator: every case must hold for each of these.
  for (let seed = 1; seed <= 8; seed += 1) {
    const result = run(test, seed * 7919);
    shown ??= result;
    for (const problem of test.expect(result)) problems.push(`seed ${seed}: ${problem}`);
  }
  if (shown === null) continue;
  const summary = `${shown.failed ? "gave up" : `${shown.ratio.toFixed(2)}${shown.half ? " at half rate" : ""}`}, ${shown.changes.length} change${shown.changes.length === 1 ? "" : "s"}${shown.changes.length > 0 ? `, last at ${shown.settledAt.toFixed(1)}s` : ""}, late ${percent(shown.late)}, in the last minute ${percent(shown.lateAtEnd)}`;
  console.log(`${problems.length === 0 ? "ok  " : "FAIL"} ${test.name}: ${summary}`);
  if (trace) console.log(`       ${shown.changes.map((change) => `${change.at.toFixed(1)}s→${change.ratio}`).join("  ")}  remembered ${JSON.stringify(shown.remembered)}`);
  for (const problem of problems.slice(0, 6)) console.log(`       ${problem}`);
  if (problems.length > 0) wrong += 1;
}
console.log(wrong === 0 ? `${cases.length}/${cases.length} cases held` : `${wrong} of ${cases.length} cases did not hold`);
if (wrong > 0) process.exitCode = 1;
