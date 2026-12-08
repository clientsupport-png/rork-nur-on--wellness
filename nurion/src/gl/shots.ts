/**
 * Where the camera stands, and what the light is doing, at every moment of the page.
 *
 * A shot is a flat list of numbers, so two of them can be blended, and so the director can lay weight
 * and inertia over the whole list at once. Distances are metres: the symbol's ring is one metre in radius
 * and lies at the origin, under 0.3 m of water. On the floor, +x is right and +z is towards the reader.
 */

export type SceneId = "hero" | "meaning" | "philosophy" | "doors" | "hour" | "daylight" | "finale";

export interface Shot {
  /** The camera orbits a point on the water: azimuth, elevation (radians) and distance. */
  az: number;
  el: number;
  dist: number;
  tx: number;
  tz: number;
  /** Vertical field of view, degrees. */
  fov: number;
  /** Where the camera's axis meets the screen, -1…1 from its centre. */
  sx: number;
  sy: number;
  roll: number;
  /** The light: night, the warmth of late sun, the yellow of the page that follows, shade. */
  night: number;
  warm: number;
  yellow: number;
  shade: number;
  sunAz: number;
  sunEl: number;
  sun: number;
  /** The pool of sunlight on the floor. A very large radius lights everything. */
  poolX: number;
  poolZ: number;
  poolR: number;
  /** How lively the surface is. */
  wave: number;
  /** The clearing in the mist: centre, where the mist begins, where it is complete. */
  mistX: number;
  mistZ: number;
  mistA: number;
  mistB: number;
  haze: number;
  hazeAt: number;
  /** How strongly the inlay glows. */
  glow: number;
  /** Where the leaf likes to rest, and its length (0: no leaf). */
  leafX: number;
  leafZ: number;
  leafS: number;
}

export interface Env {
  /** The stage, in CSS pixels. */
  w: number;
  h: number;
  /** The height of the scene's picture, in CSS pixels. Pinned frames use the small viewport. */
  frame: number;
  portrait: boolean;
  /** Radius of the loader's ring, in CSS pixels. */
  ring: number;
}

const DAY: Shot = {
  az: 0,
  el: Math.PI / 2,
  dist: 6,
  tx: 0,
  tz: 0,
  fov: 32,
  sx: 0,
  sy: 0,
  roll: 0,
  night: 0,
  warm: 0,
  yellow: 0,
  shade: 0,
  sunAz: -2.3,
  sunEl: 0.87,
  sun: 1,
  poolX: 0,
  poolZ: 0,
  poolR: 400,
  wave: 1,
  mistX: 0,
  mistZ: 0,
  mistA: 1.2,
  mistB: 2.4,
  haze: 0,
  hazeAt: 3,
  glow: 0,
  leafX: 0.4,
  leafZ: -0.52,
  leafS: 0.36,
};

export const CHANNELS = Object.keys(DAY) as (keyof Shot)[];

export function createShot(): Shot {
  return { ...DAY };
}

export function copyShot(from: Shot, to: Shot): void {
  for (const key of CHANNELS) to[key] = from[key];
}

export function mixShots(a: Shot, b: Shot, t: number, out: Shot): void {
  for (const key of CHANNELS) out[key] = a[key] + (b[key] - a[key]) * t;
}

/** The floor lies 0.3 m down, but seen through water from above it appears this deep. */
const APPARENT = 0.225;

/** Where the two characters sit inside the ring, and how tall one of them is. */
const SAI = { x: -0.262, z: -0.247 };
const SEI = { x: -0.262, z: 0.158 };
const CHARACTER = 0.4;

const rad = (degrees: number): number => (degrees * Math.PI) / 180;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
const span = (t: number, from: number, to: number): number => clamp01((t - from) / (to - from));
export const smooth = (t: number): number => t * t * (3 - 2 * t);
export const smoother = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);

/** How far away the camera must stand for `metres` to span `pixels` on screen. */
function reach(metres: number, pixels: number, env: Env, fov = DAY.fov): number {
  return (metres * (env.h / 2)) / (Math.max(pixels, 1) * Math.tan(rad(fov) / 2));
}

/** The vertical shift that puts the camera's axis a fraction of the picture below its top. */
function fromTop(env: Env, fraction: number): number {
  return 1 - (2 * fraction * env.frame) / env.h;
}

/** Straight down at the symbol, exactly where the loader has drawn it. */
export function introShot(env: Env, s: Shot): void {
  copyShot(DAY, s);
  s.dist = reach(1, env.ring, env) - APPARENT;
  s.mistA = 1.04;
  s.mistB = 1.5;
  s.wave = 0.55;
}

function hero(t: number, env: Env, s: Shot): void {
  const e = smoother(t);
  // The first sight of the symbol is through quiet water, so it reads at once.
  s.wave = lerp(0.8, 0.92, e);
  if (env.portrait) {
    // The pool sits above the words.
    const ring = lerp(0.27, 0.31, e) * env.w;
    s.az = lerp(-0.26, -0.08, e);
    s.el = rad(lerp(52, 82, e));
    s.dist = reach(1, ring, env) - APPARENT * Math.sin(s.el);
    s.sy = fromTop(env, lerp(0.29, 0.32, e));
    s.mistA = 1.1;
    s.mistB = lerp(1.9, 1.8, e);
    return;
  }
  // The pool sits to the right of the words, and turns to face the reader as the page begins to move.
  const ring = lerp(0.26, 0.3, e) * env.h;
  s.az = lerp(-0.32, -0.1, e);
  s.el = rad(lerp(50, 82, e));
  s.dist = reach(1, ring, env) - APPARENT * Math.sin(s.el);
  s.sx = lerp(0.44, 0.36, e);
  s.sy = 0.02;
  // The clearing has no edge: the stone thins into the page over more than a metre.
  s.mistX = lerp(0.14, 0, e);
  s.mistZ = lerp(0.1, 0, e);
  s.mistA = lerp(1.2, 1.12, e);
  s.mistB = lerp(2.7, 2.1, e);
}

function meaning(t: number, env: Env, s: Shot): void {
  const unit = Math.min(env.h, env.w / 0.62);
  // Three beats: the first character, the second, then the whole symbol.
  const toSei = smoother(span(t, 0.3, 0.4));
  const toWhole = smoother(span(t, 0.63, 0.78));

  const closeX = lerp(SAI.x, SEI.x, toSei);
  const closeZ = lerp(SAI.z, SEI.z, toSei);
  s.tx = lerp(closeX, 0, toWhole);
  s.tz = lerp(closeZ, 0, toWhole);

  // Pixels per metre: one character 0.28 of the unit tall, then the ring 0.27 of the unit in radius.
  const close = (0.28 * unit) / CHARACTER;
  const whole = 0.27 * unit;
  const scale = close * Math.pow(whole / close, toWhole);
  // Within a beat the camera never quite stops: it goes on leaning in.
  const lean = 1 - 0.05 * (span(t, 0, 0.3) * (1 - toSei) + span(t, 0.4, 0.63) * toSei * (1 - toWhole) + span(t, 0.78, 1) * toWhole);

  s.az = lerp(-0.05, 0.03, t);
  s.el = rad(lerp(86, 84, toWhole));
  s.dist = (reach(1, scale, env) - APPARENT) * lean;
  s.mistX = s.tx;
  s.mistZ = s.tz;
  // Close on one character the mist is soft enough for its neighbour to fade, not to be cut.
  s.mistA = lerp(0.17, 1.1, toWhole);
  s.mistB = lerp(0.56, 2, toWhole);
  s.wave = lerp(0.6, 0.9, toWhole);
  if (env.portrait) s.sy = fromTop(env, 0.33);
  else s.sx = 0.28;
}

function philosophy(t: number, env: Env, s: Shot): void {
  const e = smooth(t);
  // Down at the water's edge: the pool runs out to a horizon lost in mist, with the sun low beyond it.
  s.az = lerp(0.03, 0.2, e);
  s.el = rad(lerp(14, 25, e));
  s.dist = Math.max(lerp(5.2, 4.3, e), reach(1, 0.4 * env.w, env));
  s.sy = fromTop(env, lerp(0.73, 0.67, e));
  s.mistA = 2.6;
  s.mistB = 5.2;
  s.haze = 0.14;
  s.hazeAt = 3.2;
  s.sunAz = -2.89;
  s.sunEl = rad(15);
  s.sun = 1.1;
  s.warm = 0.22;
  s.wave = 1.05;
}

function hour(t: number, env: Env, s: Shot): void {
  // A sundial: a pool of sunlight crosses the floor as the hour passes, and stands on the symbol
  // in the middle of the third quarter.
  const noon = 0.625;
  const before = smooth(span(t, 0, noon));
  const after = smooth(span(t, noon, 1));

  s.az = lerp(-0.9, 0.9, t);
  s.el = rad(34);
  s.dist = Math.max(5.6, reach(1.25, 0.4 * env.w, env));
  if (env.portrait) s.sy = fromTop(env, 0.68);
  else {
    s.sx = 0.3;
    s.sy = -0.25;
  }
  s.mistA = 1.7;
  s.mistB = 3.3;
  s.shade = 0.12;
  s.sun = 1.5;
  s.poolR = 1.1;
  s.poolX = lerp(-1.6, 0, before) + lerp(0, 1.9, after);
  s.poolZ = lerp(0.3, 0, before) + lerp(0, -0.4, after);
  s.sunEl = rad(lerp(24, 62, before) + lerp(0, -46, after));
  s.sunAz = lerp(2.24, Math.PI, before) + lerp(0, 0.9, after);
  s.warm = lerp(0.5, 0.2, before) + lerp(0, 0.7, after);
  // The page that follows is Soft Yellow; the mist turns with it.
  s.yellow = smooth(span(t, 0.78, 1));
  s.wave = 0.85;
}

function daylight(_t: number, env: Env, s: Shot): void {
  // Look into the shallows over the emblem. Frame the full inlay even in a narrow viewport.
  s.az = 0.12;
  s.el = rad(32);
  s.fov = 36;
  s.dist = Math.max(4.2, reach(1, env.w * 0.38, env, s.fov));
  s.sy = -0.26;
  s.mistA = 3.2;
  s.mistB = 7;
  s.haze = 0.13;
  s.hazeAt = s.dist - 0.9;
  s.sun = 1.35;
  s.wave = 1.12;
  s.leafS = 0;
}

function finale(t: number, env: Env, s: Shot): void {
  const e = smooth(t);
  s.night = 1;
  s.az = lerp(-0.12, 0.1, e);
  s.el = rad(lerp(14, 23, e));
  s.dist = Math.max(lerp(5.4, 4.4, e), reach(1, 0.4 * env.w, env));
  s.sy = lerp(-0.44, -0.36, e);
  s.mistA = 2.6;
  s.mistB = 5;
  s.haze = 0.18;
  s.hazeAt = 3;
  // The moon stands low, so its path on the water lies inside the frame.
  s.sunAz = -2.9;
  s.sunEl = rad(15);
  s.sun = 0.7;
  s.wave = 0.8;
  s.glow = lerp(0.05, 1, smooth(span(t, 0, 0.6)));
}

const SCENES: Record<Exclude<SceneId, "doors">, (t: number, env: Env, s: Shot) => void> = {
  hero,
  meaning,
  philosophy,
  hour,
  daylight,
  finale,
};

/** The shot for a moment (0–1) of a scene. */
export function sceneShot(id: SceneId, t: number, env: Env, s: Shot): void {
  copyShot(DAY, s);
  if (id !== "doors") SCENES[id](clamp01(t), env, s);
}

/** Where each scene rests when nothing may move. */
export const STILL: Record<SceneId, number> = {
  hero: 0,
  meaning: 0.83,
  philosophy: 0.5,
  doors: 0,
  hour: 0.625,
  daylight: 0,
  finale: 0.8,
};

export interface Cue {
  scene: SceneId;
  /** The moment of the scene at which a drop falls. */
  t: number;
  x: number;
  z: number;
  strength: number;
}

/** Drops the page lets fall as it is read. */
export const CUES: readonly Cue[] = [
  { scene: "meaning", t: 0.06, x: SAI.x + 0.02, z: SAI.z, strength: 0.5 },
  { scene: "meaning", t: 0.43, x: SEI.x - 0.02, z: SEI.z, strength: 0.5 },
  { scene: "meaning", t: 0.8, x: 0, z: 0, strength: 1 },
  // Two drops, far apart, whose rings meet over the symbol.
  { scene: "philosophy", t: 0.4, x: -1.25, z: 0.2, strength: 1 },
  { scene: "philosophy", t: 0.47, x: 1.15, z: -0.35, strength: 1 },
  { scene: "philosophy", t: 0.82, x: 0.1, z: 0.55, strength: 0.8 },
  { scene: "hour", t: 0.25, x: -0.9, z: 0.5, strength: 0.8 },
  { scene: "hour", t: 0.5, x: -0.2, z: -0.3, strength: 0.8 },
  { scene: "hour", t: 0.75, x: 0.7, z: 0.2, strength: 0.9 },
  { scene: "finale", t: 0.55, x: 0, z: 0, strength: 1.1 },
];

export interface DoorState {
  /** The window's size while its door is closed, in CSS pixels. */
  width: number;
  /** 0–1: the pointer, or focus, rests on it. */
  hover: number;
}

/** Where the Movement stream runs, and which way. */
export const STREAM = { x: 9.2, z: 6.4, dirX: 0.819, dirZ: -0.574 };

/**
 * What each door looks onto. The wall frames these views, so there is no clearing in the mist:
 * Beauty looks close at the characters, Recovery at the still pool, Movement at the stream,
 * and Longevity at the shallows. The chosen view stays with the door all the way through.
 */
export function doorShot(index: number, env: Env, door: DoorState, s: Shot): void {
  copyShot(DAY, s);
  s.mistA = 400;
  s.mistB = 500;

  if (index === 2) {
    s.tx = STREAM.x;
    s.tz = STREAM.z;
    s.az = 0.62;
    s.el = rad(41);
    s.dist = 3.5 * (1 - 0.06 * door.hover);
    s.wave = 1.3 + 0.4 * door.hover;
    s.sunAz = -2.55;
    s.sunEl = rad(40);
    s.haze = 0.05;
    s.hazeAt = 5;
    s.leafS = 0.34;
    return;
  }

  if (index === 1) {
    s.el = rad(89.5);
    s.dist = reach(1, 0.39 * door.width, env) - APPARENT;
    s.wave = lerp(0.42, 0.05, door.hover);
    s.leafS = 0.3;
    return;
  }

  if (index === 3) {
    s.el = rad(62);
    s.az = -0.6;
    s.tx = 0.55;
    s.tz = 0.22;
    s.dist = reach(0.9, 0.56 * Math.max(door.width, 80), env) * (1 - 0.07 * door.hover);
    s.wave = 0.57;
    s.leafS = 0;
    return;
  }

  s.tx = SAI.x + 0.02;
  s.tz = -0.04;
  s.az = 0.5;
  s.el = rad(37);
  // The pair of characters, 0.86 m from top to bottom, a little wider than the closed window.
  s.dist = reach(0.5, 0.56 * Math.max(door.width, 80), env) * (1 - 0.1 * door.hover);
  s.wave = 0.75;
  s.leafS = 0;
}
