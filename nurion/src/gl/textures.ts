import * as THREE from "three";

/** Small, fast, seedable generator: every visit sees the same stone and the same water. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finish(texture: THREE.DataTexture, anisotropy: number): THREE.DataTexture {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** One octave of tileable value noise, added into `out` with the given weight. */
function addOctave(out: Float32Array, size: number, period: number, weight: number, random: () => number): void {
  const lattice = new Float32Array(period * period);
  for (let i = 0; i < lattice.length; i += 1) lattice[i] = random();

  for (let y = 0; y < size; y += 1) {
    const fy = (y / size) * period;
    const y0 = Math.floor(fy);
    const ty = fy - y0;
    const sy = ty * ty * (3 - 2 * ty);
    const rowA = (y0 % period) * period;
    const rowB = ((y0 + 1) % period) * period;
    for (let x = 0; x < size; x += 1) {
      const fx = (x / size) * period;
      const x0 = Math.floor(fx);
      const tx = fx - x0;
      const sx = tx * tx * (3 - 2 * tx);
      const xa = x0 % period;
      const xb = (x0 + 1) % period;
      const top = lattice[rowA + xa] + (lattice[rowA + xb] - lattice[rowA + xa]) * sx;
      const bottom = lattice[rowB + xa] + (lattice[rowB + xb] - lattice[rowB + xa]) * sx;
      out[y * size + x] += (top + (bottom - top) * sy) * weight;
    }
  }
}

function fbm(size: number, periods: readonly number[], random: () => number): Float32Array {
  const out = new Float32Array(size * size);
  let weight = 0.5;
  let total = 0;
  for (const period of periods) {
    addOctave(out, size, period, weight, random);
    total += weight;
    weight *= 0.5;
  }
  for (let i = 0; i < out.length; i += 1) out[i] /= total;
  return out;
}

/**
 * The stone's grain, baked once: R soft clouds, G fine speckle, B thin veins, A white noise (for dithering).
 * It tiles, so the floor can run to the horizon.
 */
export function bakeStone(anisotropy: number, size = 256): THREE.DataTexture {
  const random = mulberry32(7411);
  const clouds = fbm(size, [3, 6, 12, 24], random);
  const speckle = fbm(size, [32, 64, 128], random);
  const veins = fbm(size, [2, 4, 8, 16, 32], random);
  const data = new Uint8Array(size * size * 4);

  for (let i = 0; i < size * size; i += 1) {
    const ridge = 1 - Math.abs(veins[i] * 2 - 1) * 2.6;
    data[i * 4] = Math.round(Math.min(1, Math.max(0, (clouds[i] - 0.5) * 1.9 + 0.5)) * 255);
    data[i * 4 + 1] = Math.round(Math.min(1, Math.max(0, (speckle[i] - 0.5) * 2.4 + 0.5)) * 255);
    data[i * 4 + 2] = Math.round(Math.pow(Math.min(1, Math.max(0, ridge)), 5) * 255);
    data[i * 4 + 3] = Math.floor(random() * 256);
  }

  return finish(new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType), anisotropy);
}

/** Values are stored as `value / WAVE_PACK`, so four standard deviations fit in a byte. */
export const WAVE_PACK = 4;

export interface WaveBand {
  /** Slope (R, G), Laplacian (B) and height (A) of the wave field at phase 0 … */
  a: THREE.DataTexture;
  /** … and a quarter period later. `a·cos(ωt) + b·sin(ωt)` is the field at time t. */
  b: THREE.DataTexture;
  /** How the same two fields bend: Laplacian (R), hxx − hzz (G) and 2·hxz (B). This is what focuses light. */
  curveA: THREE.DataTexture;
  curveB: THREE.DataTexture;
  /** How far light is carried by one unit of stored slope when one unit of stored bend focuses it, in tiles. */
  reach: number;
}

/**
 * A band of water waves, baked as a sum of plane waves that tile. Every wave travels along its own
 * direction, so the surface never slides like a texture: it changes shape. Alongside its slope the bake
 * keeps the whole second derivative, because light is gathered where the surface curves in any one
 * direction, not where it curves on average: that is what draws caustics as a net of lines, not as blots.
 */
export interface WaveSpec {
  seed: number;
  /** The longest and the shortest wave, counted in waves across one tile. */
  kMin: number;
  kMax: number;
  count: number;
  /** How quickly a wave's bend falls as it shortens. At 0 every length bends the surface as much. */
  falloff?: number;
  /** The share of the waves that run along one axis, either way, instead of anywhere. */
  lean?: number;
  /** That axis, and how far to either side of it they stray, in radians. */
  axis?: number;
  spread?: number;
}

export function bakeWaves(spec: WaveSpec, anisotropy: number, size = 256): WaveBand {
  const { seed, kMin, kMax, count, falloff = 0, lean = 0, axis = 0, spread = 0.6 } = spec;
  const random = mulberry32(seed);
  const TAU = Math.PI * 2;
  const n = size * size;
  // h, hx, hz, lap, hxx − hzz, 2·hxz: once for each quadrature.
  const field = Array.from({ length: 12 }, () => new Float32Array(n));

  const cu = new Float32Array(size);
  const su = new Float32Array(size);
  const cv = new Float32Array(size);
  const sv = new Float32Array(size);

  for (let wave = 0; wave < count; wave += 1) {
    let angle = random() * TAU;
    if (lean > 0 && random() < lean) {
      // Water that has somewhere to go runs mostly one way and back: most of these keep near the axis.
      const turn = angle / Math.PI;
      const offset = (turn % 1) * 2 - 1;
      angle = axis + (turn < 1 ? 0 : Math.PI) + offset * Math.abs(offset) * spread;
    }
    const magnitude = kMin + (kMax - kMin) * Math.pow(random(), 0.8);
    let kx = Math.round(Math.cos(angle) * magnitude);
    const kz = Math.round(Math.sin(angle) * magnitude);
    if (kx === 0 && kz === 0) kx = Math.ceil(kMin);
    const k2 = kx * kx + kz * kz;
    // Amplitude falls with the square of the wavenumber: slopes stay gentle, curvature stays even.
    // A falloff tips that towards the long waves, which then draw the broad shapes of the net.
    const amplitude = ((0.55 + random() * 0.9) / k2) * Math.pow(Math.sqrt(k2) / kMin, -falloff);
    const phase = random() * TAU;

    for (let i = 0; i < size; i += 1) {
      const u = (TAU * kx * i) / size;
      const v = (TAU * kz * i) / size + phase;
      cu[i] = Math.cos(u);
      su[i] = Math.sin(u);
      cv[i] = Math.cos(v);
      sv[i] = Math.sin(v);
    }

    const gx = amplitude * TAU * kx;
    const gz = amplitude * TAU * kz;
    const bend = amplitude * TAU * TAU;
    const lap = bend * k2;
    const diff = bend * (kx * kx - kz * kz);
    const cross = bend * 2 * kx * kz;

    for (let y = 0; y < size; y += 1) {
      const cy = cv[y];
      const sy = sv[y];
      const row = y * size;
      for (let x = 0; x < size; x += 1) {
        const cos = cu[x] * cy - su[x] * sy;
        const sin = su[x] * cy + cu[x] * sy;
        const i = row + x;
        field[0][i] += amplitude * cos;
        field[1][i] -= gx * sin;
        field[2][i] -= gz * sin;
        field[3][i] -= lap * cos;
        field[4][i] -= diff * cos;
        field[5][i] -= cross * cos;
        field[6][i] += amplitude * sin;
        field[7][i] += gx * cos;
        field[8][i] += gz * cos;
        field[9][i] -= lap * sin;
        field[10][i] -= diff * sin;
        field[11][i] -= cross * sin;
      }
    }
  }

  const rms = (...channels: number[]): number => {
    let sum = 0;
    for (const channel of channels) {
      const values = field[channel];
      for (let i = 0; i < n; i += 1) sum += values[i] * values[i];
    }
    return Math.sqrt(sum / (n * channels.length)) || 1;
  };
  const height = rms(0, 6);
  const slope = rms(1, 2, 7, 8);
  const laplacian = rms(3, 9);

  const store = (value: number): number => Math.round(Math.min(1, Math.max(0, value / WAVE_PACK / 2 + 0.5)) * 255);
  const pack = (r: Float32Array, rScale: number, g: Float32Array, gScale: number, b: Float32Array, bScale: number, a: Float32Array | null, aScale: number): THREE.DataTexture => {
    const data = new Uint8Array(n * 4);
    for (let i = 0; i < n; i += 1) {
      data[i * 4] = store(r[i] / rScale);
      data[i * 4 + 1] = store(g[i] / gScale);
      data[i * 4 + 2] = store(b[i] / bScale);
      data[i * 4 + 3] = a === null ? 255 : store(a[i] / aScale);
    }
    return finish(new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType), anisotropy);
  };

  return {
    a: pack(field[1], slope, field[2], slope, field[3], laplacian, field[0], height),
    b: pack(field[7], slope, field[8], slope, field[9], laplacian, field[6], height),
    curveA: pack(field[3], laplacian, field[4], laplacian, field[5], laplacian, null, 1),
    curveB: pack(field[9], laplacian, field[10], laplacian, field[11], laplacian, null, 1),
    reach: slope / laplacian,
  };
}
