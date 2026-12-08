import * as THREE from "three";

import type { WaveBand } from "./textures";

/**
 * The net of light on the floor.
 *
 * Sunlight comes down as a flat sheet. The ripple bends each part of it a little differently, so by the
 * time the sheet reaches the stone it has been drawn thin in places and folded over itself in others.
 * This pass does exactly that to a sheet of triangles, once for each of three colours, and adds up what
 * lands on every point of one tile of floor. The folds are the bright threads; nothing is painted on.
 */

/** The net is stored as a fraction of this, so its threads keep their brightness in eight bits too. */
export const NET_PACK = 8;

/**
 * How strongly the ripple has bent the light by the time it lands. At 1 the sheet folds everywhere and
 * the floor is a hard mosaic; the pool is shallow, so most of the light is still only gathering.
 */
const FOCUS = 0.8;

const VERTEX = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;

in vec2 position;

uniform sampler2D uWaveA;
uniform sampler2D uWaveB;
uniform sampler2D uCurveA;
uniform sampler2D uCurveB;
uniform vec4 uPhase;   // zw: cos, sin of the ripple's clock
uniform float uFocus;
uniform float uReach;  // how far a unit of slope carries the light, in tiles

out vec3 vLight;

void main() {
  // Red bends least and blue most, which fringes the threads.
  float colour = float(gl_InstanceID);
  float focus = uFocus * (0.965 + 0.035 * colour);

  vec2 slope = ((textureLod(uWaveA, position, 0.0).xy - 0.5) * uPhase.z + (textureLod(uWaveB, position, 0.0).xy - 0.5) * uPhase.w) * 8.0;
  vec3 bend = ((textureLod(uCurveA, position, 0.0).xyz - 0.5) * uPhase.z + (textureLod(uCurveB, position, 0.0).xyz - 0.5) * uPhase.w) * 8.0;

  // How much this part of the sheet has been squeezed: det(I + H). At zero it folds.
  float det = 1.0 + focus * bend.x + 0.25 * focus * focus * (bend.x * bend.x - dot(bend.yz, bend.yz));
  float light = inversesqrt(det * det + 0.012) / ${NET_PACK.toFixed(1)};
  vLight = light * vec3(equal(vec3(colour), vec3(0.0, 1.0, 2.0)));

  vec2 landed = position + slope * (focus * uReach);
  gl_Position = vec4(landed * 2.0 - 1.0, 0.0, 1.0);
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;

in vec3 vLight;
out vec4 fragColor;

void main() {
  fragColor = vec4(vLight, 1.0);
}
`;

export interface Caustics {
  texture: THREE.Texture;
  /** Draws the net as the ripple stands now. */
  render(): void;
  dispose(): void;
}

export function createCaustics(
  renderer: THREE.WebGLRenderer,
  band: WaveBand,
  phase: THREE.Vector4,
  anisotropy: number,
  compact: boolean,
): Caustics {
  const size = compact ? 512 : 1024;
  const cells = compact ? 128 : 256;
  // Light that lands in the tile may have set out from just beyond it.
  const margin = Math.ceil(cells * 0.1);
  const side = cells + margin * 2 + 1;

  const positions = new Float32Array(side * side * 2);
  for (let j = 0; j < side; j += 1) {
    for (let i = 0; i < side; i += 1) {
      const at = (j * side + i) * 2;
      positions[at] = (i - margin + 0.5) / cells;
      positions[at + 1] = (j - margin + 0.5) / cells;
    }
  }

  const quads = side - 1;
  const indices = new Uint32Array(quads * quads * 6);
  let next = 0;
  for (let j = 0; j < quads; j += 1) {
    for (let i = 0; i < quads; i += 1) {
      const a = j * side + i;
      const b = a + 1;
      const c = a + side;
      const d = c + 1;
      indices[next] = a;
      indices[next + 1] = b;
      indices[next + 2] = c;
      indices[next + 3] = b;
      indices[next + 4] = d;
      indices[next + 5] = c;
      next += 6;
    }
  }

  const geometry = new THREE.InstancedBufferGeometry();
  geometry.instanceCount = 3;
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 2));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  // The sheet has no depth for three to measure.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.5, 0.5, 0), 1);

  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    // Where the sheet lies over itself, its light adds up.
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    uniforms: {
      uWaveA: { value: band.a },
      uWaveB: { value: band.b },
      uCurveA: { value: band.curveA },
      uCurveB: { value: band.curveB },
      uPhase: { value: phase },
      uFocus: { value: FOCUS },
      uReach: { value: band.reach },
    },
  });

  const float = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
  const target = new THREE.WebGLRenderTarget(size, size, {
    type: float ? THREE.HalfFloatType : THREE.UnsignedByteType,
    format: THREE.RGBAFormat,
    colorSpace: THREE.NoColorSpace,
    depthBuffer: false,
    stencilBuffer: false,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    magFilter: THREE.LinearFilter,
    minFilter: THREE.LinearMipmapLinearFilter,
    generateMipmaps: true,
    anisotropy,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const camera = new THREE.Camera();
  const clear = new THREE.Color();

  return {
    texture: target.texture,
    render() {
      const before = renderer.getRenderTarget();
      const alpha = renderer.getClearAlpha();
      renderer.getClearColor(clear);
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, false, false);
      renderer.render(scene, camera);
      renderer.setRenderTarget(before);
      renderer.setClearColor(clear, alpha);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      target.dispose();
    },
  };
}
