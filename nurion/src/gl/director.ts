/**
 * The director. Once a frame it takes where the page stands, decides where the camera is and what the
 * light is doing, lets the drops fall, moves the leaf, and writes all of it into the water's uniforms.
 *
 * It owns no three.js objects and draws nothing: it only answers one question, "is there a new frame
 * to draw?", after leaving the uniforms ready for it. It never reads the layout while preparing a frame:
 * the scenes and the doors are measured when the page changes shape, and a frame is arithmetic on that.
 */

import { hasFinePointer, loaderRingRadius, prefersReducedMotion } from "@/lib/env";
import { page as scroll } from "@/scroll/page";
import { experience } from "@/state/experience";

import {
  CHANNELS,
  CUES,
  STILL,
  STREAM,
  copyShot,
  createShot,
  doorShot,
  introShot,
  mixShots,
  sceneShot,
  smooth,
  smoother,
  type DoorState,
  type Env,
  type SceneId,
  type Shot,
} from "./shots";
import { MAX_RINGS, display, linear, type WaterUniforms } from "./water";
import { DOOR_AIM, DOOR_COUNT, VIEW_DAYLIGHT, VIEW_MAIN, world } from "./world";

export interface Director {
  /**
   * Prepares the next frame. `now` is in seconds; the stage is `width` × `height` CSS pixels, drawn into
   * a buffer of the given size. Returns false when nothing needs to be drawn.
   */
  update(now: number, width: number, height: number, bufferWidth: number, bufferHeight: number, force?: boolean): boolean;
  /** True when the page has moved or changed shape under the stage since the last frame was prepared. */
  behind(): boolean;
  /** The seam between the shallows and the finale must move with the page, even on a held frame. */
  crossingFinale(): boolean;
  dispose(): void;
}

type RGB = readonly [number, number, number];

interface Scene {
  id: SceneId;
  element: HTMLElement;
  /** The pinned frame inside the scene, when it has one. */
  frame: HTMLElement | null;
  frameHeight: number;
  /** Where the scene lies on the page, in document coordinates: measured when the page changes shape. */
  pageTop: number;
  pageBottom: number;
  /** Where it lies on the screen in this frame. */
  top: number;
  bottom: number;
}

/** The place in the wall where a door's window stands. `top` is in document coordinates. */
interface Slot {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Ring {
  x: number;
  z: number;
  born: number;
  strength: number;
  wavelength: number;
  speed: number;
  spread: number;
  view: number;
  life: number;
  wake: boolean;
}

const SCENE_IDS: readonly SceneId[] = ["daylight", "finale"];
const DAYLIGHT_FLOW = VIEW_DAYLIGHT * 4;
const TAU = Math.PI * 2;
/** Depth of the water, in metres. Must match the shader. */
const DEPTH = 0.3;
/** How quickly the camera settles on a new position. Critically damped: it never overshoots. */
const WEIGHT = 8;
/** The angle at which the leaf likes to lie. */
const LEAF_REST = -0.5;

// The light is the brand deck's: warm by day, and at night the Deep Brown of the page with a Soft Yellow lamp.
const AMBIENT_DAY: RGB = [0.79, 0.765, 0.735];
const AMBIENT_LATE: RGB = [0.8, 0.7, 0.6];
const AMBIENT_NIGHT: RGB = [0.066, 0.031, 0.014];
const SUN_DAY: RGB = [0.33, 0.295, 0.24];
const SUN_LATE: RGB = [0.44, 0.29, 0.15];
const MOON: RGB = [0.115, 0.086, 0.043];
const GLOW: RGB = [1, 0.8, 0.42];

const rgb = (v: { x: number; y: number; z: number }): RGB => [v.x, v.y, v.z];
const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

function blend(a: RGB, b: RGB, t: number, out: [number, number, number]): void {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
}

function atRest(): Shot {
  const shot = createShot();
  for (const key of CHANNELS) shot[key] = 0;
  return shot;
}

/** One exact step of a critically damped spring, for every channel of a shot at once. */
function settle(live: Shot, speed: Shot, goal: Shot, omega: number, dt: number): void {
  const decay = Math.exp(-omega * dt);
  for (const key of CHANNELS) {
    const offset = live[key] - goal[key];
    const push = (speed[key] + omega * offset) * dt;
    live[key] = goal[key] + (offset + push) * decay;
    speed[key] = (speed[key] - omega * push) * decay;
  }
}

export function createDirector(uniforms: WaterUniforms, options: { compact: boolean }): Director {
  const reduced = prefersReducedMotion();
  const fine = hasFinePointer();
  const ringCap = options.compact ? 5 : MAX_RINGS;
  const wakeCap = options.compact ? 2 : 3;

  // What the water mirrors: blush overhead and the ivory of the page at the horizon; by night, brown.
  const skyTopDay = rgb(linear("#E7CCC5"));
  const skyLowDay = rgb(linear("#F2EBE2"));
  const skyTopNight = rgb(linear("#26170D"));
  const skyLowNight = rgb(linear("#3B2414"));
  // The page itself, exactly as the stylesheet paints it: `--ivory`, `--yellow`, `--brown`.
  const pageIvory = rgb(display("#F2EBE2"));
  const pageYellow = rgb(display("#F4E1A7"));
  const pageBrown = rgb(display("#3B2414"));

  let scenes: Scene[] = [];
  let finale: Scene | undefined;
  const daylight = createShot();
  let dayCut = 0;
  const slots: (Slot | null)[] = Array(DOOR_COUNT).fill(null);
  let measured = false;
  /** The measurements have changed since a frame was last prepared from them. */
  let shifted = false;
  let sinceQuery = 0;
  let screenWas = 0;

  const env: Env = { w: 1, h: 1, frame: 1, portrait: false, ring: 100 };
  let scale = 1;
  let mode: "none" | "page" | "doors" = "none";
  let showing = false;
  let last = -1;
  // Under reduced motion the water is a photograph: time stands at a moment with some shape to it.
  let clock = reduced ? 3.2 : 0;
  let signature = Number.NaN;

  // The camera.
  const goal = createShot();
  const live = createShot();
  const speed = atRest();
  const other = createShot();
  const drawn = createShot();
  let scrollY = scroll.y;
  /** How fast the page is moving, in screens per second. */
  let pace = 0;

  // The doors.
  const doorShots = Array.from({ length: DOOR_COUNT }, createShot);
  const doorStates: DoorState[] = Array.from({ length: DOOR_COUNT }, () => ({ width: 240, hover: 0 }));
  const portalLight = { ...createShot(), warm: 0.12 };
  const streamFlow = new Float32Array(4);
  let hoverWas = -1;
  let nextCareDrop = 1.6;

  // The pointer.
  const pointer = { x: 0, y: 0, glideX: 0, glideY: 0, seen: false, blocked: true };
  const hit = { x: 0, z: 0, view: VIEW_MAIN };
  const wake = { x: 1e6, z: 1e6, time: -10, view: -1 };

  // The water.
  const rings: Ring[] = [];
  const leaf = { x: 0.4, z: -0.52, vx: 0, vz: 0, angle: LEAF_REST, spin: 0 };
  const drifter = { along: -1.1 };
  let cueScene: Scene | null = null;
  let cueAt = 0;

  const colour: [number, number, number] = [0, 0, 0];
  const colourB: [number, number, number] = [0, 0, 0];
  /** How far the mist has closed over the whole view, 0–1. Only reduced motion uses it. */
  let veil = 0;

  /**
   * Finds the scenes and the doors and measures them. Called by the page's clock when the page has
   * changed shape, before anything has been written in that frame: these are the stage's only reads.
   */
  function measure(): void {
    const found: HTMLElement[] = [];
    document.querySelectorAll<HTMLElement>("[data-scene]").forEach((element) => {
      if (SCENE_IDS.includes(element.dataset.scene as SceneId)) found.push(element);
    });
    // A scene keeps its record for as long as its element lives: the cues remember which one they were in.
    const same = found.length === scenes.length && found.every((element, index) => scenes[index].element === element);
    if (!same) {
      scenes = found.map((element) => ({
        id: element.dataset.scene as SceneId,
        element,
        frame: null,
        frameHeight: 0,
        pageTop: 0,
        pageBottom: 0,
        top: 0,
        bottom: 0,
      }));
      finale = scenes.find((scene) => scene.id === "finale");
      shifted = true;
    }

    const y = scroll.y;
    const differs = (a: number, b: number): boolean => Math.abs(a - b) > 0.01;
    for (const scene of scenes) {
      const rect = scene.element.getBoundingClientRect();
      scene.frame = scene.element.querySelector<HTMLElement>("[data-frame]");
      const frameHeight = scene.frame === null ? 0 : scene.frame.getBoundingClientRect().height;
      const pageTop = rect.top + y;
      const pageBottom = rect.bottom + y;
      if (differs(pageTop, scene.pageTop) || differs(pageBottom, scene.pageBottom) || differs(frameHeight, scene.frameHeight)) {
        shifted = true;
      }
      scene.pageTop = pageTop;
      scene.pageBottom = pageBottom;
      scene.frameHeight = frameHeight;
    }

    // A window fills its slot while it stands in the wall, and the slot stays put when the window leaves.
    const windows = document.querySelectorAll<HTMLElement>("[data-door-window]");
    for (let i = 0; i < DOOR_COUNT; i += 1) {
      const place = windows[i]?.parentElement ?? null;
      if (place === null) {
        if (slots[i] !== null) shifted = true;
        slots[i] = null;
        continue;
      }
      const rect = place.getBoundingClientRect();
      const before = slots[i];
      const top = rect.top + y;
      if (
        before === null ||
        differs(before.left, rect.left) ||
        differs(before.top, top) ||
        differs(before.width, rect.width) ||
        differs(before.height, rect.height)
      ) {
        shifted = true;
      }
      slots[i] = { left: rect.left, top, width: rect.width, height: rect.height };
    }

    measured = true;
    sinceQuery = 0;
  }

  /** Anything that is not the open water: opaque parts of the page, and dialogs other than a room's window. */
  function blocked(target: EventTarget | null): boolean {
    if (!(target instanceof Element)) return true;
    return target.closest('[data-scene="finale"]') === null;
  }

  /** Casts a point of the screen onto the water. Uses the cameras of the frame that is on screen. */
  function cast(clientX: number, clientY: number): boolean {
    if (mode === "none") return false;
    const px = clientX * scale;
    const py = (env.h - clientY) * scale;

    let view = VIEW_MAIN;
    if (mode === "doors") {
      if (!world.travel.inside || world.travel.index < 0) return false;
      view = world.travel.index;
    }

    const q = view * 4;
    const o = view * 3;
    const sx = ((px - uniforms.lens[q + 1]) / uniforms.lens[q + 3]) * uniforms.lens[q];
    const sy = ((py - uniforms.lens[q + 2]) / uniforms.lens[q + 3]) * uniforms.lens[q];
    const dy = uniforms.fwd[o + 1] + sx * uniforms.right[o + 1] + sy * uniforms.up[o + 1];
    if (dy > -1e-3) return false;
    const reach = -uniforms.pos[o + 1] / dy;
    const x = uniforms.pos[o] + (uniforms.fwd[o] + sx * uniforms.right[o] + sy * uniforms.up[o]) * reach;
    const z = uniforms.pos[o + 2] + (uniforms.fwd[o + 2] + sx * uniforms.right[o + 2] + sy * uniforms.up[o + 2]) * reach;

    // In the mist there is no water to touch.
    const begin = uniforms.mist[q + 2];
    if (begin < 100) {
      const away = Math.hypot(x - uniforms.mist[q], z - uniforms.mist[q + 1]);
      if (away > (begin + uniforms.mist[q + 3]) * 0.5) return false;
    }

    hit.x = x;
    hit.z = z;
    hit.view = view;
    return true;
  }

  function addRing(x: number, z: number, strength: number, view: number, isWake: boolean): void {
    if (reduced) return;
    if (rings.length >= ringCap) {
      // The oldest wake gives way first, then the oldest drop.
      let index = rings.findIndex((ring) => ring.wake);
      if (index < 0) index = 0;
      rings.splice(index, 1);
    }
    rings.push(
      isWake
        ? { x, z, born: clock, strength, wavelength: 0.11, speed: 0.26, spread: 0.03 + strength * 0.6, view, life: 2.6, wake: true }
        : { x, z, born: clock, strength: 0.22 * strength, wavelength: 0.16, speed: 0.32, spread: 0.035, view, life: 9, wake: false },
    );
  }

  function writeRings(): void {
    for (let i = rings.length - 1; i >= 0; i -= 1) {
      if (clock - rings[i].born > rings[i].life) rings.splice(i, 1);
    }
    for (let i = 0; i < rings.length; i += 1) {
      const ring = rings[i];
      const q = i * 4;
      // A ring leaves quietly: its last stretch fades rather than stops.
      const fade = 1 - smooth(clamp01((clock - ring.born - ring.life * 0.6) / (ring.life * 0.4)));
      uniforms.ring[q] = ring.x;
      uniforms.ring[q + 1] = ring.z;
      uniforms.ring[q + 2] = ring.born;
      uniforms.ring[q + 3] = ring.strength * fade;
      uniforms.ringP[q] = ring.wavelength;
      uniforms.ringP[q + 1] = ring.speed;
      uniforms.ringP[q + 2] = ring.view;
      uniforms.ringP[q + 3] = ring.spread;
    }
    uniforms.set("uRingCount", rings.length);
  }

  /** The leaf rests where it likes, wanders a little, and is carried by every ring that passes under it. */
  function moveLeaf(dt: number, homeX: number, homeZ: number, view: number): void {
    if (reduced) {
      leaf.x = homeX;
      leaf.z = homeZ;
      leaf.angle = LEAF_REST;
      return;
    }

    const wantX = homeX + Math.sin(clock * 0.13) * 0.05 + Math.sin(clock * 0.071 + 1.3) * 0.035;
    const wantZ = homeZ + Math.cos(clock * 0.11) * 0.04;
    let ax = (wantX - leaf.x) * 0.55 - leaf.vx * 0.9;
    let az = (wantZ - leaf.z) * 0.55 - leaf.vz * 0.9;
    let turn = (LEAF_REST + Math.sin(clock * 0.05) * 0.5 - leaf.angle) * 0.3 - leaf.spin * 0.8;

    for (const ring of rings) {
      if (ring.view !== view) continue;
      const age = clock - ring.born;
      if (age <= 0) continue;
      const dx = leaf.x - ring.x;
      const dz = leaf.z - ring.z;
      const away = Math.hypot(dx, dz) + 1e-4;
      const e = (away - ring.speed * age) / (0.055 + ring.spread * age);
      if (Math.abs(e) > 2.6) continue;
      const push = (ring.strength * Math.exp(-0.5 * e * e - age * 0.42) * 2.6) / Math.sqrt(0.6 + ring.speed * age * 2.2);
      ax += (dx / away) * push;
      az += (dz / away) * push;
      turn += push * 1.4 * Math.sign(dx * Math.sin(leaf.angle) - dz * Math.cos(leaf.angle));
    }

    leaf.vx += ax * dt;
    leaf.vz += az * dt;
    leaf.spin += turn * dt;
    leaf.x += leaf.vx * dt;
    leaf.z += leaf.vz * dt;
    leaf.angle += leaf.spin * dt;
  }

  function writeLeaf(view: number, x: number, z: number, angle: number, length: number): void {
    const q = view * 4;
    uniforms.leaf[q] = x;
    uniforms.leaf[q + 1] = z;
    uniforms.leaf[q + 2] = angle;
    uniforms.leaf[q + 3] = length;
  }

  /** One camera: where it stands, where its axis meets the screen (device pixels, y up), and its air. */
  function writeView(view: number, shot: Shot, centreX: number, centreY: number, perUnit: number): void {
    const sa = Math.sin(shot.az);
    const ca = Math.cos(shot.az);
    const se = Math.sin(shot.el);
    const ce = Math.cos(shot.el);
    const o = view * 3;

    uniforms.pos[o] = shot.tx + shot.dist * sa * ce;
    uniforms.pos[o + 1] = shot.dist * se;
    uniforms.pos[o + 2] = shot.tz + shot.dist * ca * ce;
    uniforms.fwd[o] = -sa * ce;
    uniforms.fwd[o + 1] = -se;
    uniforms.fwd[o + 2] = -ca * ce;

    const cr = Math.cos(shot.roll);
    const sr = Math.sin(shot.roll);
    const rx = ca;
    const rz = -sa;
    const ux = -sa * se;
    const uy = ce;
    const uz = -ca * se;
    uniforms.right[o] = rx * cr + ux * sr;
    uniforms.right[o + 1] = uy * sr;
    uniforms.right[o + 2] = rz * cr + uz * sr;
    uniforms.up[o] = ux * cr - rx * sr;
    uniforms.up[o + 1] = uy * cr;
    uniforms.up[o + 2] = uz * cr - rz * sr;

    const q = view * 4;
    uniforms.lens[q] = Math.tan((shot.fov * Math.PI) / 360);
    uniforms.lens[q + 1] = centreX;
    uniforms.lens[q + 2] = centreY;
    uniforms.lens[q + 3] = perUnit;
    uniforms.mist[q] = shot.mistX;
    uniforms.mist[q + 1] = shot.mistZ;
    uniforms.mist[q + 2] = shot.mistA;
    uniforms.mist[q + 3] = shot.mistB;
    uniforms.air[q] = shot.hazeAt;
    uniforms.air[q + 1] = shot.haze;
    uniforms.air[q + 2] = shot.wave;
    uniforms.air[q + 3] = shot.sun;
    uniforms.pool[q] = shot.poolX;
    uniforms.pool[q + 1] = shot.poolZ;
    uniforms.pool[q + 2] = shot.poolR;
    uniforms.pool[q + 3] = 0.42;
  }

  /** The cinematic view's sun, sky, and the colour its mist takes from the page. */
  function writeLight(shot: Shot, wall: RGB | null): void {
    const night = clamp01(shot.night);
    const warm = clamp01(shot.warm);
    const lit = 1 - clamp01(shot.shade);

    blend(AMBIENT_DAY, AMBIENT_LATE, warm, colour);
    blend(colour, AMBIENT_NIGHT, night, colour);
    uniforms.ambCol.set(colour[0] * lit, colour[1] * lit, colour[2] * lit);
    blend(SUN_DAY, SUN_LATE, warm, colour);
    blend(colour, MOON, night, colour);
    uniforms.sunCol.set(colour[0], colour[1], colour[2]);
    blend(skyTopDay, skyTopNight, night, colour);
    uniforms.skyTop.set(colour[0], colour[1], colour[2]);
    blend(skyLowDay, skyLowNight, night, colour);
    uniforms.skyLow.set(colour[0], colour[1], colour[2]);
    blend(pageIvory, pageYellow, clamp01(shot.yellow), colourB);
    blend(colourB, pageBrown, night, colour);
    uniforms.mistCol.set(colour[0], colour[1], colour[2]);
    if (wall === null) uniforms.wallCol.set(colour[0], colour[1], colour[2]);
    else uniforms.wallCol.set(wall[0], wall[1], wall[2]);
    uniforms.glowCol.set(GLOW[0], GLOW[1], GLOW[2]);
    uniforms.set("uGlow", Math.max(0, shot.glow));

    const sa = Math.sin(shot.sunAz);
    const ca = Math.cos(shot.sunAz);
    const se = Math.sin(shot.sunEl);
    const ce = Math.cos(shot.sunEl);
    uniforms.sunDir.set(sa * ce, se, ca * ce);
    uniforms.sunAlong.set(sa, ca);
    // Light bends as it enters: it reaches the floor a little further from the sun than it went in.
    const lay = DEPTH * Math.tan(Math.asin(ce * 0.75));
    uniforms.sunLay.set(sa * lay, ca * lay, se);
  }

  /** A number that changes whenever the picture would. Lets a still stage skip frames. */
  function fingerprint(): number {
    let sum = uniforms.res.x * 3.1 + uniforms.res.y * 7.3 + (mode === "doors" ? 11 : 5);
    const fold = (values: Float32Array, weight: number): void => {
      for (let i = 0; i < values.length; i += 1) sum += values[i] * (i + 1) * weight;
    };
    fold(uniforms.pos, 1.13);
    fold(uniforms.fwd, 2.17);
    fold(uniforms.lens, 0.31);
    fold(uniforms.rect, 0.57);
    fold(uniforms.shape, 0.73);
    fold(uniforms.mist, 1.9);
    fold(uniforms.air, 2.3);
    fold(uniforms.pool, 0.41);
    fold(uniforms.leaf, 1.7);
    return sum + uniforms.mistCol.x * 13 + uniforms.ambCol.x * 17 + uniforms.sunDir.x * 19 + veil * 23 + dayCut * 29;
  }

  function page(scene: Scene, index: number, snap: boolean, dt: number): void {
    mode = "page";
    const pinned = scene.frame !== null;
    const length = scene.bottom - scene.top;
    const screen = scroll.height;
    // A normal-flow scene reads over its entire pass through the viewport, not a sticky hold.
    const travel = pinned ? length - env.frame : length + screen;
    const t = clamp01(((pinned ? 0 : screen) - scene.top) / Math.max(1, travel));
    // The pinned picture follows its sticky frame. An unpinned picture follows the section's centre.
    let shift = scene.top;
    if (pinned && scene.top <= 0) shift = Math.min(0, scene.bottom - scene.frameHeight);
    else if (!pinned) shift += (length - env.frame) / 2;
    veil = 0;

    sceneShot(scene.id, reduced ? STILL[scene.id] : t, env, goal);

    // Two scenes that touch are one stretch of water: the camera travels from one to the other.
    const before = index > 0 ? scenes[index - 1] : null;
    if (before !== null && before.id !== "doors" && before.id !== "daylight" && scene.top > 0 && Math.abs(before.bottom - scene.top) < 2) {
      const across = clamp01(1 - scene.top / Math.max(1, before.frameHeight || env.frame));
      if (reduced) {
        // Nothing glides: the mist closes on one view and opens on the next.
        if (across < 0.5) sceneShot(before.id, STILL[before.id], env, goal);
        veil = smooth(1 - Math.abs(across * 2 - 1));
      } else {
        sceneShot(before.id, 1, env, other);
        mixShots(other, goal, smoother(across), goal);
      }
      shift = pinned ? 0 : shift * smoother(across);
    }

    // Drops the page lets fall as it is read.
    if (!reduced && !snap && cueScene === scene && Math.abs(t - cueAt) < 0.3) {
      const low = Math.min(cueAt, t);
      const high = Math.max(cueAt, t);
      if (high > low) {
        for (const cue of CUES) {
          if (cue.scene === scene.id && cue.t > low && cue.t <= high) addRing(cue.x, cue.z, cue.strength, VIEW_MAIN, false);
        }
      }
    }
    cueScene = scene;
    cueAt = t;

    const arrived = smoother(clamp01(world.intro));
    if (arrived < 1) {
      introShot(env, other);
      mixShots(other, goal, arrived, goal);
    }

    if (snap) {
      copyShot(goal, live);
      for (const key of CHANNELS) speed[key] = 0;
    } else {
      settle(live, speed, goal, WEIGHT, dt);
    }

    // What a hand adds to a camera: it leans with the page, follows the eye a little, and is never dead still.
    copyShot(live, drawn);
    if (!reduced) {
      const steep = Math.cos(drawn.el);
      const sa = Math.sin(drawn.az);
      const ca = Math.cos(drawn.az);
      const slide = drawn.dist * 0.012 * arrived;
      drawn.el += (clamp(pace, -2, 2) * 0.014 - pointer.glideY * 0.02 * steep + Math.sin(clock * 0.17 + 1) * 0.003) * arrived;
      drawn.az += (pointer.glideX * 0.04 + Math.sin(clock * 0.21) * 0.006) * steep * arrived;
      drawn.fov += Math.min(Math.abs(pace), 2.5) * 0.5 * arrived;
      drawn.tx += (ca * pointer.glideX - sa * pointer.glideY) * slide;
      drawn.tz += (-sa * pointer.glideX - ca * pointer.glideY) * slide;
    }
    drawn.el = clamp(drawn.el, 0.09, 1.566);

    writeView(
      VIEW_MAIN,
      drawn,
      (env.w / 2) * (1 + drawn.sx) * scale,
      ((env.h / 2) * (1 + drawn.sy) - shift) * scale,
      (env.h / 2) * scale,
    );
    uniforms.set("uPortal", 0);
    uniforms.set("uVeil", veil);

    moveLeaf(dt, live.leafX, live.leafZ, VIEW_MAIN);
    writeLeaf(VIEW_MAIN, leaf.x, leaf.z, leaf.angle, live.leafS);
    writeLight(drawn, null);
  }

  function portal(snap: boolean, dt: number): void {
    mode = "doors";
    veil = 0;
    cueScene = null;
    uniforms.set("uPortal", 1);
    uniforms.set("uVeil", 0);

    const front = world.travel.index < 0 ? 0 : world.travel.index;
    for (let i = 0; i < DOOR_COUNT; i += 1) {
      const q = i * 4;
      const slot = slots[i];
      if (slot === null) {
        uniforms.shape[q + 1] = 0;
        continue;
      }

      // A window that has left the wall is pinned to the screen: the doors say where, as they move it.
      const travelling = world.travel.index === i;
      const left = travelling ? world.travel.left : slot.left;
      const top = travelling ? world.travel.top : slot.top - scroll.y;
      const wide = travelling ? world.travel.width : slot.width;
      const tall = travelling ? world.travel.height : slot.height;
      const dolly = travelling ? world.travel.dolly : 0;

      const state = doorStates[i];
      // Use the doorway's original framing as the camera moves forward through its opening.
      if (slot.width > 1) state.width = slot.width;
      const wanted = !reduced && world.doorHover === i ? 1 : 0;
      state.hover = snap ? 0 : state.hover + (wanted - state.hover) * (1 - Math.exp(-dt * 4.5));

      const shot = doorShots[i];
      doorShot(i, env, state, shot);
      if (!reduced) shot.az += Math.sin(clock * 0.19 + i * 2.1) * 0.008;
      // A small push forward keeps the original subject in view after the arch has passed.
      shot.dist *= 1 - dolly * 0.14;

      const centreX = left + wide / 2;
      const centreY = top + tall / 2;
      // The water lies beyond the wall, so it slides a little against its window as the page moves.
      const lag = (centreY - env.frame / 2) * 0.14 * (1 - dolly);
      const aimY = centreY + tall * (DOOR_AIM - 0.5) * dolly;
      writeView(i, shot, centreX * scale, (env.h - aimY + lag) * scale, (env.h / 2) * scale);

      uniforms.rect[q] = centreX * scale;
      uniforms.rect[q + 1] = (env.h - centreY) * scale;
      uniforms.rect[q + 2] = (wide / 2) * scale;
      uniforms.rect[q + 3] = (tall / 2) * scale;
      uniforms.shape[q] = (wide / 2) * scale;
      uniforms.shape[q + 1] = 1 - clamp01(world.doorDim[i]);
      uniforms.shape[q + 2] = clamp(wide * 0.035, 8, 16) * scale;
      uniforms.shape[q + 3] = 56 * scale;
    }
    for (let i = 0; i < DOOR_COUNT; i += 1) uniforms.order[i] = (front + i) % DOOR_COUNT;

    // The daylight camera borrows a door's slot outside portal mode.
    uniforms.flow.fill(0, DAYLIGHT_FLOW, DAYLIGHT_FLOW + 4);

    // The Movement stream keeps its directional current as the viewer passes through.
    const lively = 1 + 0.6 * doorStates[2].hover;
    const range = 2.6;
    if (!reduced) {
      streamFlow[0] += STREAM.dirX * 0.34 * lively * dt;
      streamFlow[1] += STREAM.dirZ * 0.34 * lively * dt;
      streamFlow[2] += STREAM.dirX * 0.5 * lively * dt;
      streamFlow[3] += STREAM.dirZ * 0.5 * lively * dt;
      drifter.along += 0.36 * lively * dt;
      if (drifter.along > range) drifter.along -= range * 2;
    }
    uniforms.flow.set(streamFlow, 8);
    const sway = Math.sin(drifter.along * 0.8 + 1) * 0.2 - 0.08;
    writeLeaf(
      2,
      STREAM.x + STREAM.dirX * drifter.along - STREAM.dirZ * sway,
      STREAM.z + STREAM.dirZ * drifter.along + STREAM.dirX * sway,
      Math.atan2(STREAM.dirZ, STREAM.dirX) + 0.35 + drifter.along * 0.3,
      doorShots[2].leafS,
    );

    // Recovery keeps the floating leaf, and Beauty sends out single ripples.
    moveLeaf(dt, doorShots[1].leafX, doorShots[1].leafZ, 1);
    writeLeaf(1, leaf.x, leaf.z, leaf.angle, doorShots[1].leafS);
    if (!reduced) {
      const hovered = world.doorHover === 0 && hoverWas !== 0;
      nextCareDrop -= dt;
      if (hovered || nextCareDrop <= 0) {
        const turn = clock * 2.399;
        addRing(doorShots[0].tx + Math.cos(turn) * 0.1, doorShots[0].tz + Math.sin(turn) * 0.13, hovered ? 0.9 : 0.75, 0, false);
        nextCareDrop = 4.2;
      }
    }
    hoverWas = world.doorHover;

    writeLight(portalLight, pageIvory);
  }

  function update(now: number, width: number, height: number, bufferWidth: number, bufferHeight: number, force = false): boolean {
    const dt = last < 0 ? 1 / 60 : clamp(now - last, 0, 0.1);
    last = now;

    if (document.hidden || width < 2 || height < 2) {
      showing = false;
      return false;
    }

    // The scenes may not be on the page yet, or may have been taken off it: ask for them now and then.
    sinceQuery += 1;
    const lost = scenes.length === 0 || !scenes[0].element.isConnected;
    if (lost && sinceQuery > 30) {
      sinceQuery = 0;
      scroll.invalidate();
    }
    if (!measured) {
      showing = false;
      return false;
    }

    env.w = width;
    env.h = height;
    env.ring = loaderRingRadius(width, height);
    scale = bufferHeight / height;
    uniforms.res.set(bufferWidth, bufferHeight);
    const screen = scroll.height;
    const y = scroll.y;
    shifted = false;
    screenWas = screen;

    // The shallows stay fixed behind the light sections, separate from the finale's moving camera.
    // While the opening intro plays, keep daylight water active behind the intro overlay and hide
    // the floor bronze logo so only the single opening brushstroke emblem appears.
    const introActive = experience.get().phase !== "ready";
    uniforms.set("uHideSymbol", introActive ? 1 : 0);
    let dayVisible = introActive;
    let lead = -1;
    for (let i = 0; i < scenes.length; i += 1) {
      const scene = scenes[i];
      scene.top = scene.pageTop - y;
      scene.bottom = scene.pageBottom - y;
      if (scene.top >= screen || scene.bottom <= 0) continue;
      if (scene.id === "daylight") dayVisible = true;
      else lead = i;
    }

    // A lifted window is fixed in the viewport, even if another water scene is also near the fold.
    if (world.travel.index >= 0) {
      const doors = scenes.findIndex((scene) => scene.id === "doors");
      if (doors >= 0) lead = doors;
    }

    const moved = y - scrollY;
    scrollY = y;

    if (lead < 0 && !dayVisible) {
      // The water is behind an opaque part of the page.
      showing = false;
      mode = "none";
      cueScene = null;
      world.drops.length = 0;
      pace = 0;
      return false;
    }

    const scene = scenes[lead];
    const snap = !showing || reduced || world.intro < 1;
    showing = scene !== undefined;
    const sectionHeight = scene === undefined || scene.id === "doors" ? screen : scene.bottom - scene.top;
    env.frame = scene?.frameHeight || Math.min(screen, height, sectionHeight);
    env.portrait = width < 900 && width <= env.frame * 1.2;

    if (!reduced) {
      clock += dt;
      const rate = moved / Math.max(dt, 1 / 240) / Math.max(screen, 1);
      pace = snap ? 0 : pace + (rate - pace) * (1 - Math.exp(-dt * 5));
      const wantX = fine && pointer.seen ? (pointer.x / width) * 2 - 1 : 0;
      const wantY = fine && pointer.seen ? 1 - (pointer.y / Math.max(screen, 1)) * 2 : 0;
      const ease = 1 - Math.exp(-dt * 2.5);
      pointer.glideX += (clamp(wantX, -1, 1) - pointer.glideX) * ease;
      pointer.glideY += (clamp(wantY, -1, 1) - pointer.glideY) * ease;
    }

    // Drops that were let fall since the last frame.
    for (const drop of world.drops) addRing(drop.x, drop.z, drop.strength, drop.view, false);
    world.drops.length = 0;

    if (scene === undefined) {
      mode = "none";
      cueScene = null;
      uniforms.set("uPortal", 0);
    } else if (scene.id === "doors") portal(snap, dt);
    else page(scene, lead, snap, dt);

    // A single draw handles both cameras at the Contact → Finale boundary. CSS still covers dry sections.
    dayCut = !dayVisible ? bufferHeight : scene === undefined ? 0 : clamp((height - scene.top) * scale, 0, bufferHeight);
    uniforms.set("uDaylightCut", dayCut);
    if (dayVisible && scene?.id !== "doors") {
      sceneShot("daylight", 0, env, daylight);
      writeView(VIEW_DAYLIGHT, daylight, bufferWidth / 2, (height / 2) * (1 + daylight.sy) * scale, bufferHeight / 2);
      writeLeaf(VIEW_DAYLIGHT, 0, 0, 0, 0);
      // Carry the broad swell and finer bands of light at different speeds and angles, even at rest.
      // The shared clock is frozen under reduced motion, so this current freezes with it.
      uniforms.flow[DAYLIGHT_FLOW] = clock * 0.24;
      uniforms.flow[DAYLIGHT_FLOW + 1] = clock * 0.09;
      uniforms.flow[DAYLIGHT_FLOW + 2] = clock * 0.34;
      uniforms.flow[DAYLIGHT_FLOW + 3] = clock * -0.14;
    }

    // The existing pointer wake is confined to the finale, never the editorial background.
    if (scene?.id === "finale" && !reduced && fine && pointer.seen && !pointer.blocked && world.intro >= 1 && cast(pointer.x, pointer.y)) {
      const gone = Math.hypot(hit.x - wake.x, hit.z - wake.z);
      const since = clock - wake.time;
      if (wake.view !== hit.view) {
        wake.x = hit.x;
        wake.z = hit.z;
        wake.view = hit.view;
        wake.time = clock;
      } else if (gone > 0.16 && since > 0.28) {
        let wakes = 0;
        for (const ring of rings) if (ring.wake) wakes += 1;
        if (wakes < wakeCap) {
          const swift = clamp01(gone / Math.max(since, 0.05) / 1.6);
          addRing(hit.x, hit.z, 0.03 + 0.06 * swift, hit.view, true);
          wake.x = hit.x;
          wake.z = hit.z;
          wake.time = clock;
        }
      }
    }

    writeRings();
    uniforms.set("uTime", clock);
    uniforms.phase.set(
      Math.cos((clock * TAU) / 7.5),
      Math.sin((clock * TAU) / 7.5),
      Math.cos((clock * TAU) / 4.6),
      Math.sin((clock * TAU) / 4.6),
    );

    if (reduced && !force) {
      const next = fingerprint();
      if (next === signature) return false;
      signature = next;
    }
    return true;
  }

  const onMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.seen = true;
    pointer.blocked = blocked(event.target);
  };
  const onLeave = (): void => {
    pointer.seen = false;
  };
  const onClick = (event: MouseEvent): void => {
    if (reduced || !showing || world.intro < 1) return;
    const target = event.target;
    if (!(target instanceof Element) || blocked(target)) return;
    if (target.closest("a, button, input, textarea, select, label, summary") !== null) return;
    if (cast(event.clientX, event.clientY)) addRing(hit.x, hit.z, 0.9, hit.view, false);
  };

  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  window.addEventListener("click", onClick);
  const unfollow = scroll.follow({ measure });

  return {
    update,
    behind() {
      return shifted || scroll.y !== scrollY || scroll.height !== screenWas;
    },
    crossingFinale() {
      if (finale === undefined || (!shifted && scroll.y === scrollY && scroll.height === screenWas)) return false;
      const wasVisible = finale.pageTop < scrollY + screenWas && finale.pageBottom > scrollY;
      const isVisible = finale.pageTop < scroll.y + scroll.height && finale.pageBottom > scroll.y;
      return wasVisible !== isVisible || (isVisible && (shifted || finale.pageTop >= Math.min(scrollY, scroll.y)));
    },
    dispose() {
      unfollow();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("click", onClick);
      rings.length = 0;
    },
  };
}
