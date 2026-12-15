import * as THREE from "three";

import { createCaustics } from "./caustics";
import { FRAGMENT, VERTEX } from "./shader";
import { bakeStone, bakeWaves } from "./textures";
import { VIEW_MAIN } from "./world";

const VIEWS = VIEW_MAIN + 1;
export const MAX_RINGS = 8;

/** The size of one tile of the long swell, in metres. Must match TILE1 in the shader. */
const SWELL_TILE = 3.4;

/** sRGB hex → linear RGB, for colours the shader lights. */
export function linear(hex: string): THREE.Vector3 {
  const channel = (offset: number): number => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  };
  return new THREE.Vector3(channel(1), channel(3), channel(5));
}

/** sRGB hex → display RGB, for colours that must match the page exactly. */
export function display(hex: string): THREE.Vector3 {
  const channel = (offset: number): number => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return new THREE.Vector3(channel(1), channel(3), channel(5));
}

/**
 * Every value the shader reads. The per-view and per-ring arrays are flat, so a frame writes numbers
 * into them without allocating anything.
 */
export interface WaterUniforms {
  res: THREE.Vector2;
  /** vec3 per view. */
  pos: Float32Array;
  right: Float32Array;
  up: Float32Array;
  fwd: Float32Array;
  /** vec4 per view. */
  lens: Float32Array;
  rect: Float32Array;
  shape: Float32Array;
  mist: Float32Array;
  air: Float32Array;
  flow: Float32Array;
  leaf: Float32Array;
  pool: Float32Array;
  /** vec4 per ring. */
  ring: Float32Array;
  ringP: Float32Array;
  phase: THREE.Vector4;
  order: Int32Array;
  sunDir: THREE.Vector3;
  sunAlong: THREE.Vector2;
  sunLay: THREE.Vector3;
  sunCol: THREE.Vector3;
  ambCol: THREE.Vector3;
  skyTop: THREE.Vector3;
  skyLow: THREE.Vector3;
  mistCol: THREE.Vector3;
  wallCol: THREE.Vector3;
  glowCol: THREE.Vector3;
  /** Scalars live on the material's uniform objects. */
  set(name: "uTime" | "uGlow" | "uVeil" | "uPortal" | "uRingCount" | "uDaylightCut" | "uHideSymbol", value: number): void;
}

export interface Water {
  material: THREE.RawShaderMaterial;
  geometry: THREE.BufferGeometry;
  uniforms: WaterUniforms;
  /** Draws the net of light for this moment. Call it before the water itself is drawn. */
  light(): void;
  dispose(): void;
}

/** The pool: one triangle that covers the screen, and the material that draws the water on it. */
export function createWater(renderer: THREE.WebGLRenderer, symbol: THREE.Texture, anisotropy: number, compact: boolean): Water {
  symbol.colorSpace = THREE.NoColorSpace;
  symbol.wrapS = THREE.ClampToEdgeWrapping;
  symbol.wrapT = THREE.ClampToEdgeWrapping;
  symbol.magFilter = THREE.LinearFilter;
  symbol.minFilter = THREE.LinearMipmapLinearFilter;
  symbol.generateMipmaps = true;
  symbol.anisotropy = anisotropy;
  symbol.needsUpdate = true;

  const stone = bakeStone(anisotropy);
  // A slow swell that rocks what lies beneath, and the ripple that draws the net of light. The ripple
  // runs mostly one way and back, as water does in a basin, so its light lies in long drawn threads
  // and not in a honeycomb; its longer waves bend the most, so the threads are not all one weight.
  const long = bakeWaves({ seed: 1187, kMin: 3, kMax: 7, count: 30 }, anisotropy);
  const short = bakeWaves({ seed: 4273, kMin: 4.5, kMax: 18, count: 64, falloff: 0.45, lean: 0.5, axis: 0.5, spread: 0.7 }, anisotropy);

  const values: WaterUniforms = {
    res: new THREE.Vector2(1, 1),
    pos: new Float32Array(VIEWS * 3),
    right: new Float32Array(VIEWS * 3),
    up: new Float32Array(VIEWS * 3),
    fwd: new Float32Array(VIEWS * 3),
    lens: new Float32Array(VIEWS * 4),
    rect: new Float32Array(VIEWS * 4),
    shape: new Float32Array(VIEWS * 4),
    mist: new Float32Array(VIEWS * 4),
    air: new Float32Array(VIEWS * 4),
    flow: new Float32Array(VIEWS * 4),
    leaf: new Float32Array(VIEWS * 4),
    pool: new Float32Array(VIEWS * 4),
    ring: new Float32Array(MAX_RINGS * 4),
    ringP: new Float32Array(MAX_RINGS * 4),
    phase: new THREE.Vector4(1, 0, 1, 0),
    order: new Int32Array([0, 1, 2, 3]),
    sunDir: new THREE.Vector3(0, 1, 0),
    sunAlong: new THREE.Vector2(1, 0),
    sunLay: new THREE.Vector3(0, 0, 1),
    sunCol: new THREE.Vector3(0.33, 0.295, 0.24),
    ambCol: new THREE.Vector3(0.79, 0.765, 0.735),
    skyTop: linear("#E7CCC5"),
    skyLow: linear("#F2EBE2"),
    mistCol: display("#F2EBE2"),
    wallCol: display("#F2EBE2"),
    glowCol: new THREE.Vector3(1, 0.8, 0.42),
    set(name, value) {
      material.uniforms[name].value = value;
    },
  };

  const net = createCaustics(renderer, short, values.phase, anisotropy, compact);

  // Rings that have not fallen yet sit far in the past, where the shader skips them at once.
  for (let i = 0; i < MAX_RINGS; i += 1) {
    values.ring[i * 4 + 2] = -1e4;
    values.ringP[i * 4] = 0.16;
    values.ringP[i * 4 + 1] = 0.3;
    values.ringP[i * 4 + 2] = -1;
    values.ringP[i * 4 + 3] = 0.035;
  }

  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uRes: { value: values.res },
      uTime: { value: 0 },
      uPortal: { value: 0 },
      uDaylightCut: { value: 1e8 },
      uHideSymbol: { value: 0 },
      uOrder: { value: values.order },
      uRingCount: { value: 0 },
      uRing: { value: values.ring },
      uRingP: { value: values.ringP },
      uPhase: { value: values.phase },
      uStone: { value: stone },
      uSymbol: { value: symbol },
      uWaveA1: { value: long.a },
      uWaveB1: { value: long.b },
      uWaveA2: { value: short.a },
      uWaveB2: { value: short.b },
      uNet: { value: net.texture },
      uCarry: { value: SWELL_TILE * long.reach },
      uPos: { value: values.pos },
      uRight: { value: values.right },
      uUp: { value: values.up },
      uFwd: { value: values.fwd },
      uLens: { value: values.lens },
      uRect: { value: values.rect },
      uShape: { value: values.shape },
      uMist: { value: values.mist },
      uAir: { value: values.air },
      uFlow: { value: values.flow },
      uLeaf: { value: values.leaf },
      uPool: { value: values.pool },
      uSunDir: { value: values.sunDir },
      uSunAlong: { value: values.sunAlong },
      uSunLay: { value: values.sunLay },
      uSunCol: { value: values.sunCol },
      uAmbCol: { value: values.ambCol },
      uSkyTop: { value: values.skyTop },
      uSkyLow: { value: values.skyLow },
      uMistCol: { value: values.mistCol },
      uWallCol: { value: values.wallCol },
      // Ivory stone, the emblem inlaid in Deep Brown bronze, and a leaf in Dusty Rose.
      uStoneCol: { value: linear("#EAE0D3") },
      uBronzeCol: { value: linear("#4E301D") },
      uLeafCol: { value: linear("#C68D83") },
      uGlowCol: { value: values.glowCol },
      uGlow: { value: 0 },
      uVeil: { value: 0 },
    },
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

  return {
    material,
    geometry,
    uniforms: values,
    light() {
      net.render();
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      net.dispose();
      stone.dispose();
      for (const band of [long, short]) {
        band.a.dispose();
        band.b.dispose();
        band.curveA.dispose();
        band.curveB.dispose();
      }
    },
  };
}
