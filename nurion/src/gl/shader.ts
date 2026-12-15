/**
 * The water, drawn in one pass.
 *
 * Every pixel casts a ray from its camera to a sheet of still water, bends through the surface to a floor of
 * pale limestone, and is lit by the light that the same surface gathers on that floor. Nothing is a model:
 * the slabs, their joints, the bronze inlay, the leaf and the rings are all described where the ray lands.
 *
 * One camera looks through each arched door. On the editorial page, two views share the canvas.
 */

import { NET_PACK } from "./caustics";
import { DOOR_COUNT, VIEW_DAYLIGHT, VIEW_MAIN } from "./world";

export const VERTEX = /* glsl */ `
in vec3 position;

void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const FRAGMENT = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;

#define DOORS ${DOOR_COUNT}
#define MAIN_VIEW ${VIEW_MAIN}
#define DAYLIGHT_VIEW ${VIEW_DAYLIGHT}
#define VIEWS ${VIEW_MAIN + 1}
#define MAX_RINGS 8

out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform int uPortal;
uniform float uDaylightCut; // device pixels from the bottom: daylight above, finale below
uniform float uHideSymbol;  // 1.0 during the opening intro so only the intro emblem is shown
uniform int uOrder[DOORS];
uniform int uRingCount;
uniform vec4 uRing[MAX_RINGS];   // x, z, moment it landed, strength
uniform vec4 uRingP[MAX_RINGS];  // wavelength, speed, view, how fast the packet lengthens
uniform vec4 uPhase;             // cos, sin of each wave band's clock

uniform sampler2D uStone;
uniform sampler2D uSymbol;
uniform sampler2D uWaveA1;
uniform sampler2D uWaveB1;
uniform sampler2D uWaveA2;
uniform sampler2D uWaveB2;
uniform sampler2D uNet;       // the net of light the ripple draws on one tile of floor
uniform float uCarry;         // how far the long swell carries that net, in metres

uniform vec3 uPos[VIEWS];
uniform vec3 uRight[VIEWS];
uniform vec3 uUp[VIEWS];
uniform vec3 uFwd[VIEWS];
uniform vec4 uLens[VIEWS];   // tan(fov / 2), principal point x, y (pixels), pixels per unit
uniform vec4 uRect[VIEWS];   // a door's centre and half-size, in pixels
uniform vec4 uShape[VIEWS];  // arch radius, visibility, depth of the reveal, margin (pixels)
uniform vec4 uMist[VIEWS];   // centre x, z, where it begins, where it is complete
uniform vec4 uAir[VIEWS];    // haze start, haze density, wave amplitude, direct sun
uniform vec4 uFlow[VIEWS];   // how far each wave band has drifted
uniform vec4 uLeaf[VIEWS];   // x, z, angle, length
uniform vec4 uPool[VIEWS];   // the pool of sunlight: centre x, z, radius, penumbra

uniform vec3 uSunDir;
uniform vec2 uSunAlong;      // the horizontal direction towards the sun
uniform vec3 uSunLay;        // xy: where the light reaching a floor point entered the water; z: sin(elevation)
uniform vec3 uSunCol;
uniform vec3 uAmbCol;
uniform vec3 uSkyTop;
uniform vec3 uSkyLow;
uniform vec3 uMistCol;       // display space: exactly the colour of the page
uniform vec3 uWallCol;       // display space
uniform vec3 uStoneCol;
uniform vec3 uBronzeCol;
uniform vec3 uLeafCol;
uniform vec3 uGlowCol;
uniform float uGlow;
uniform float uVeil;         // the mist drawn over everything, 0–1

const float DEPTH = 0.3;
const float ETA = 0.7502;
const float MEDALLION = 1.52;
const vec2 SLAB = vec2(1.6, 0.8);
const float JOINT = 0.003;
const float SYMBOL_SPAN = 2.5;
const float SYMBOL_UNIT = 0.09766;
const float PACK = 8.0;
const float TILE1 = 3.4;
const float TILE2 = 2.0;
// How much of each thread of light is its glow, and how wide that glow is, in tiles of the net.
const float HALO = 0.35;
const float HALO_WIDTH = 0.012;
const mat2 TURN1 = mat2(0.8, 0.6, -0.6, 0.8);
const mat2 TURN2 = mat2(0.28, -0.96, 0.96, 0.28);
// What a metre of this water takes from the light: a little of everything, and of blue the most, so depth warms.
const vec3 ABSORB = vec3(0.04, 0.05, 0.085);
// How much the long swell bends the light on its way down, and what a ring's curvature is worth.
const float SWELL = 0.15;
const float GATHER_RING = 0.075;
const float NET_PACK = ${NET_PACK.toFixed(1)};
// What polished bronze returns of the light it mirrors.
const vec3 SHEEN = vec3(1.0, 0.74, 0.47);

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

/* The slope of the surface: two bands of baked travelling waves. */
vec2 slopes(vec2 p, int v, vec2 gx, vec2 gy) {
  vec4 flow = uFlow[v];
  vec2 u1 = TURN1 * (p - flow.xy) / TILE1;
  vec2 u2 = TURN2 * (p - flow.zw) / TILE2;
  vec2 g1x = TURN1 * gx / TILE1;
  vec2 g1y = TURN1 * gy / TILE1;
  vec2 g2x = TURN2 * gx / TILE2;
  vec2 g2y = TURN2 * gy / TILE2;

  vec2 a = (textureGrad(uWaveA1, u1, g1x, g1y).xy - 0.5) * uPhase.x
         + (textureGrad(uWaveB1, u1, g1x, g1y).xy - 0.5) * uPhase.y;
  vec2 b = (textureGrad(uWaveA2, u2, g2x, g2y).xy - 0.5) * uPhase.z
         + (textureGrad(uWaveB2, u2, g2x, g2y).xy - 0.5) * uPhase.w;

  return ((a * TURN1) * 0.04 + (b * TURN2) * 0.015) * (PACK * uAir[v].z);
}

/*
 * The net of light the ripple lays on the floor at p. The long swell is a weak lens over it: where the
 * swell gathers, the net is drawn together and brightens; swell returns how much it bends there.
 */
vec3 net(vec2 p, int v, vec2 gx, vec2 gy, out float swell) {
  vec4 flow = uFlow[v];
  float amp = uAir[v].z;
  vec2 u1 = TURN1 * (p - flow.xy) / TILE1;
  vec2 g1x = TURN1 * gx / TILE1;
  vec2 g1y = TURN1 * gy / TILE1;
  vec3 a = ((textureGrad(uWaveA1, u1, g1x, g1y).xyz - 0.5) * uPhase.x
          + (textureGrad(uWaveB1, u1, g1x, g1y).xyz - 0.5) * uPhase.y) * (PACK * SWELL * min(amp, 1.5));
  swell = a.z;

  // The light that lands here left the ripple a little way back up the swell.
  vec2 from = p - (a.xy * TURN1) * uCarry;
  vec2 u2 = TURN2 * (from - flow.zw) / TILE2;
  vec2 hx = TURN2 * gx / TILE2;
  vec2 hy = TURN2 * gy / TILE2;
  vec3 web = textureGrad(uNet, u2, hx, hy).rgb;
  // The sun is a disc and the water is not perfectly clear: each thread has a soft glow about it.
  float texels = float(textureSize(uNet, 0).x);
  float lod = 0.5 * log2(max(max(dot(hx, hx), dot(hy, hy)) * texels * texels, 1e-8));
  vec3 glow = textureLod(uNet, u2, max(lod, log2(texels * HALO_WIDTH))).rgb;
  web = mix(web, glow, HALO) * NET_PACK;
  // Calmer water draws a fainter net.
  return max(mix(vec3(1.0), web, min(amp, 1.4)), 0.1);
}

/* The rings that drops leave: their slope where the eye meets the water, their bend where the light does. */
void rings(vec2 p, int v, inout vec2 slope, inout vec3 bend) {
  for (int i = 0; i < uRingCount; i++) {
    vec4 q = uRingP[i];
    if (int(q.z + 0.5) != v) continue;
    vec4 r = uRing[i];
    float age = uTime - r.z;
    if (age <= 0.0) continue;

    vec2 d = p - r.xy;
    float dist = length(d);
    float x = dist - q.y * age;
    float sigma = 0.055 + q.w * age;
    float e = x / sigma;
    if (abs(e) > 3.6) continue;

    float k = 6.2832 / q.x;
    float envelope = exp(-0.5 * e * e);
    float c = cos(k * x);
    float s = sin(k * x);
    float life = smoothstep(0.0, 0.12, age) * exp(-age * 0.42);
    float A = r.w * life / (k * sqrt(0.6 + q.y * age * 2.2));
    float f1 = envelope * (-(e / sigma) * c - k * s);
    float f2 = envelope * (((e * e - 1.0) / (sigma * sigma) - k * k) * c + 2.0 * (e / sigma) * k * s);
    float safe = max(dist, 0.05);
    vec2 dir = d / safe;
    float around = f1 / safe;

    slope += A * f1 * dir;
    bend += A * GATHER_RING * vec3(f2 + around, (f2 - around) * vec2(dir.x * dir.x - dir.y * dir.y, 2.0 * dir.x * dir.y));
  }
}

/*
 * The light a patch of surface lays on the floor beneath it. A sheet of parallel rays through a surface
 * that bends by c is squeezed by det(I + H); where that reaches zero the rays cross, and the floor shows
 * a line of light. The three colours bend by slightly different amounts, which fringes the lines.
 */
vec3 gather(vec3 c) {
  float q = 0.25 * (c.x * c.x - dot(c.yz, c.yz));
  const vec3 spread = vec3(0.94, 1.0, 1.06);
  vec3 det = 1.0 + spread * c.x + spread * spread * q;
  vec3 light = inversesqrt(det * det + 0.02);
  // Where the rays spread there is still the light of the whole sky.
  return mix(0.4 + 0.6 * light, light, step(1.0, light));
}

/* A slender leaf lying along +x, one unit long. Signed distance, in the same units. */
float sdLeaf(vec2 p, out float across, out float along) {
  along = p.x;
  float t = clamp(p.x, 0.0, 1.0);
  float bend = 0.085 * sin(t * 3.1416);
  float halfWidth = 0.118 * pow(max(sin(3.1416 * pow(t, 0.72)), 0.0), 0.85);
  float off = p.y - bend;
  across = clamp(off / max(halfWidth, 0.004), -1.0, 1.0);
  float blade = max(abs(off) - halfWidth, max(-p.x, p.x - 1.0));
  float stem = max(abs(p.y) - 0.006, max(-p.x - 0.12, p.x - 0.03));
  return min(blade, stem);
}

vec2 leafSpace(vec2 p, vec4 leaf) {
  vec2 d = p - leaf.xy;
  float c = cos(leaf.z);
  float s = sin(leaf.z);
  return vec2(c * d.x + s * d.y, -s * d.x + c * d.y) / leaf.w + vec2(0.45, 0.0);
}

/* How much of a strip, halfWidth either side of a line dist away, a pixel px wide can see. */
float lineCover(float dist, float halfWidth, float px) {
  px = max(px, 1e-5);
  return (clamp(dist + halfWidth, -0.5 * px, 0.5 * px) - clamp(dist - halfWidth, -0.5 * px, 0.5 * px)) / px;
}

/* An opening with a round head and a square sill: b is its half-size, r the radius of the head. */
float sdArch(vec2 p, vec2 b, float r) {
  r = min(r, min(b.x, 2.0 * b.y));
  float x = abs(p.x);
  float spring = b.y - r;
  float d = max(x - b.x, p.y - b.y);
  if (p.y > spring) {
    vec2 q = vec2(x - b.x + r, p.y - spring);
    d = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }
  return max(d, -(p.y + b.y));
}

vec3 shoulder(vec3 x) {
  const float knee = 0.8;
  vec3 over = max(x - knee, 0.0);
  return min(x, vec3(knee)) + (1.0 - knee) * (1.0 - exp(-over / (1.0 - knee)));
}

/* One view of the water. Returns a display-space colour; alpha is how much of it is not mist. */
vec4 shade(int v, vec2 pix, bool daylight) {
  // The shallows have their own light even when the moonlit finale shares the screen.
  vec3 mistCol = daylight ? vec3(1.0, 0.991, 0.977) : uMistCol;
  vec3 ambCol = daylight ? vec3(0.76, 0.73, 0.69) : uAmbCol;
  vec3 sunCol = daylight ? vec3(0.38, 0.34, 0.27) : uSunCol;
  vec3 skyLow = daylight ? vec3(0.94, 0.91, 0.86) : uSkyLow;
  vec3 skyTop = daylight ? vec3(0.86, 0.83, 0.79) : uSkyTop;
  vec3 sunDir = daylight ? normalize(vec3(-0.481, 0.764, -0.430)) : uSunDir;
  vec2 sunAlong = daylight ? vec2(-0.746, -0.666) : uSunAlong;
  vec3 sunLay = daylight ? vec3(-0.124, -0.111, 0.764) : uSunLay;
  vec4 lens = uLens[v];
  vec3 right = uRight[v];
  vec3 up = uUp[v];
  vec3 ro = uPos[v];
  vec2 s = (pix - lens.yz) / lens.w;
  vec3 d = uFwd[v] + (s.x * right + s.y * up) * lens.x;

  // Above the horizon there is only light.
  if (d.y > -1e-3) return vec4(mistCol, 0.0);

  float reach = -ro.y / d.y;
  vec3 P = ro + d * reach;
  float len = length(d);
  vec3 rd = d / len;
  float dist = reach * len;

  // Mist: a clearing around what the camera attends to, and haze with distance.
  vec4 mistV = uMist[v];
  vec4 air = uAir[v];
  float clearing = 0.0;
  if (mistV.z < 100.0) {
    // The clearing has no edge to speak of, and what edge it has drifts.
    vec2 mu = P.xz * 0.09 + vec2(uTime * 0.005, -uTime * 0.0035);
    float drift = textureLod(uStone, mu, 0.0).r + 0.5 * textureLod(uStone, mu * 2.7 + 0.31, 0.0).r - 0.75;
    clearing = smoothstep(0.0, 1.0, (length(P.xz - mistV.xy) - mistV.z) / (mistV.w - mistV.z) + drift * 0.4);
  }
  float haze = 1.0 - exp(-max(dist - air.x, 0.0) * air.y);
  float mist = 1.0 - (1.0 - clearing) * (1.0 - haze) * (1.0 - (daylight ? 0.0 : uVeil));
  if (mist > 0.997) return vec4(mistCol, 0.0);

  // What one pixel covers on the water, so every texture is filtered exactly and no seam shows.
  float k = lens.x / lens.w;
  vec2 gx = -ro.y * (right.xz * d.y - d.xz * right.y) * k / (d.y * d.y);
  vec2 gy = -ro.y * (up.xz * d.y - d.xz * up.y) * k / (d.y * d.y);
  float fpx = abs(gx.x) + abs(gy.x);
  float fpz = abs(gx.y) + abs(gy.y);
  float fp = max(0.5 * (fpx + fpz), 1e-5);

  vec2 slope = slopes(P.xz, v, gx, gy);
  vec3 unbent = vec3(0.0);
  rings(P.xz, v, slope, unbent);

  // The leaf rests on the surface and lifts it a little where they meet.
  vec4 leaf = uLeaf[v];
  float leafCover = 0.0;
  float leafAcross = 0.0;
  float leafAlong = 0.0;
  if (leaf.w > 0.001) {
    vec2 lp = leafSpace(P.xz, leaf);
    if (abs(lp.x - 0.45) < 0.9 && abs(lp.y) < 0.5) {
      float ld = sdLeaf(lp, leafAcross, leafAlong) * leaf.w;
      leafCover = clamp(0.5 - ld / fp, 0.0, 1.0);
      float lip = exp(-max(ld, 0.0) / 0.014);
      vec2 away = normalize(P.xz - leaf.xy + 1e-4);
      slope -= away * lip * 0.16 * (1.0 - leafCover);
    }
  }

  // Through the surface, down to the stone.
  vec3 nr = normalize(vec3(-slope.x * 1.5, 1.0, -slope.y * 1.5));
  vec3 rr = refract(rd, nr, ETA);
  float path = DEPTH / max(-rr.y, 0.2);
  vec2 Q = P.xz + rr.xz * path;

  // The light that reaches this point of the floor entered the water a little towards the sun.
  vec2 ps = Q + sunLay.xy;
  float swell;
  vec3 web = net(ps, v, gx, gy, swell);
  vec3 bend = vec3(swell, 0.0, 0.0);
  vec2 unsloped = vec2(0.0);
  rings(ps, v, unsloped, bend);
  vec3 caustic = gather(bend) * web;

  vec4 pool = uPool[v];
  vec2 pd = Q + slope * 0.5 - pool.xy;
  float along = dot(pd, sunAlong);
  float pr = length(vec2(along * sunLay.z, length(pd - along * sunAlong)));
  float lit = 1.0 - smoothstep(pool.z - pool.w, pool.z + pool.w, pr);

  float shadow = 1.0;
  float occlusion = 1.0;
  float rim = 0.0;
  if (leaf.w > 0.001) {
    vec2 lp = leafSpace(ps + slope * 0.3, leaf);
    if (abs(lp.x - 0.45) < 1.1 && abs(lp.y) < 0.7) {
      float sa;
      float sb;
      float ld = sdLeaf(lp, sa, sb) * leaf.w;
      shadow = smoothstep(-0.012, 0.016, ld);
      occlusion = mix(0.82, 1.0, smoothstep(-0.03, 0.09, ld));
      float t = (ld - 0.018) / 0.012;
      rim = exp(-t * t);
    }
  }

  vec3 sun = sunCol * (air.w * lit * shadow) * caustic * (1.0 + 0.6 * rim);
  vec3 light = ambCol * occlusion * mix(vec3(1.0), caustic, 0.1) + sun;

  // The floor: a round slab that carries the symbol, and running-bond slabs around it.
  bool showSymbol = uHideSymbol < 0.5;
  float r = length(Q);
  vec2 rn = Q / max(r, 1e-3);
  float joint = showSymbol ? lineCover(r - MEDALLION, JOINT, abs(dot(gx, rn)) + abs(dot(gy, rn))) : 0.0;
  vec2 cell = vec2(31.0, 17.0);
  if (!showSymbol || r > MEDALLION) {
    float z = Q.y / SLAB.y + 0.5;
    float row = floor(z);
    float x = Q.x / SLAB.x + 0.5 * mod(row, 2.0) + 0.25;
    cell = vec2(floor(x), row);
    float dz = (0.5 - abs(fract(z) - 0.5)) * SLAB.y;
    float dx = (0.5 - abs(fract(x) - 0.5)) * SLAB.x;
    joint = max(joint, max(lineCover(dz, JOINT, fpz), lineCover(dx, JOINT, fpx)));
  }

  vec2 jitter = vec2(hash21(cell), hash21(cell + 7.7));
  vec4 broad = textureGrad(uStone, Q / 2.6 + jitter * 9.0, gx / 2.6, gy / 2.6);
  vec4 fine = textureGrad(uStone, Q / 0.53 + jitter * 3.0, gx / 0.53, gy / 0.53);
  float tone = 1.0 + (broad.r - 0.5) * 0.09 + (fine.g - 0.5) * 0.06 + (jitter.x - 0.5) * 0.04 + broad.b * 0.04;
  vec3 albedo = uStoneCol * tone;
  albedo *= mix(vec3(1.0), vec3(1.02, 1.0, 0.965), clamp((jitter.y - 0.5) * 1.1 + (broad.r - 0.5) * 1.4 + 0.5, 0.0, 1.0));
  albedo = mix(albedo, uStoneCol * 0.66, joint * (daylight ? 0.55 : 0.85));

  // The symbol, inlaid in bronze.
  float metal = 0.0;
  float halo = 0.0;
  float sheen = 0.0;
  // A softer bronze under editorial copy; the shape and submerged finish are the same.
  vec3 metalCol = daylight ? mix(uBronzeCol, uStoneCol, 0.58) : uBronzeCol;
  if (showSymbol && abs(Q.x) < 0.5 * SYMBOL_SPAN && abs(Q.y) < 0.5 * SYMBOL_SPAN) {
    vec2 uv = vec2(0.5 + Q.x / SYMBOL_SPAN, 0.5 - Q.y / SYMBOL_SPAN);
    vec2 sgx = vec2(gx.x, -gx.y) / SYMBOL_SPAN;
    vec2 sgy = vec2(gy.x, -gy.y) / SYMBOL_SPAN;
    float field = textureGrad(uSymbol, uv, sgx, sgy).r;
    float sd = (field - 0.5) * SYMBOL_UNIT;
    metal = clamp(sd / fp + 0.5, 0.0, 1.0);

    if (metal > 0.0) {
      // The metal is brushed one way, in long fine scratches. Each takes the sun at its own angle,
      // so the sheen lies in bands and moves across the symbol as the camera does.
      const vec2 grain = vec2(0.167, 3.3);
      float wide = textureGrad(uStone, Q * grain + 0.37, gx * grain, gy * grain).g - 0.5;
      float hair = textureGrad(uStone, Q * grain * 7.0, gx * grain * 7.0, gy * grain * 7.0).g - 0.5;
      vec2 sh = sunDir.xz * ETA;
      vec3 sunIn = vec3(sh.x, sqrt(max(1.0 - dot(sh, sh), 0.0)), sh.y);
      vec3 halfway = normalize(sunIn - rr);
      vec3 facet = normalize(vec3(0.0, 1.0, wide * 0.55 + hair * 0.3));
      sheen = pow(max(dot(facet, halfway), 0.0), 20.0);
      metalCol *= 0.92 + 0.5 * wide + 0.28 * hair;
    }

    // Close up, the edge of the metal catches the light on one side and holds a shadow on the other.
    float near = 1.0 - smoothstep(0.0012, 0.0045, fp);
    if (near > 0.0 && abs(sd) < 0.012) {
      float e = 1.5 / 1024.0;
      vec2 grad = vec2(
        textureLod(uSymbol, uv + vec2(e, 0.0), 0.0).r - textureLod(uSymbol, uv - vec2(e, 0.0), 0.0).r,
        textureLod(uSymbol, uv - vec2(0.0, e), 0.0).r - textureLod(uSymbol, uv + vec2(0.0, e), 0.0).r
      );
      grad = grad / max(length(grad), 1e-5);
      float facing = dot(-grad, sunAlong);
      float band = sd / 0.0026;
      float edge = exp(-band * band) * near;
      metalCol *= 1.0 + edge * (0.85 * max(facing, 0.0) - 0.4 * max(-facing, 0.0));
      float seam = (sd + 0.0014) / 0.0013;
      albedo *= 1.0 - 0.3 * exp(-seam * seam) * near;
    }

    halo = exp(min(sd, 0.0) / 0.02) * smoothstep(-0.0485, -0.03, sd) * 0.6;
  }
  float ringGlow = (r - 0.95) / 0.5;
  halo += 0.13 * exp(-ringGlow * ringGlow);

  vec3 glow = uGlowCol * (daylight ? 0.0 : uGlow);
  vec3 stoneLit = albedo * (light + glow * halo);
  vec3 metalLit = metalCol * (ambCol * occlusion + sun * 0.4) + SHEEN * sun * (sheen * 0.9) + glow * (0.85 + 0.35 * fine.g);
  vec3 floorCol = mix(stoneLit, metalLit, metal) * exp(-ABSORB * path);

  // What the surface reflects: a pale sky, and the sun where the water tilts towards it.
  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
  vec3 rf = reflect(rd, n);
  rf.y = abs(rf.y);
  float cosi = clamp(dot(-rd, n), 0.0, 1.0);
  float fresnel = 0.02 + 0.98 * pow(1.0 - cosi, 5.0);
  vec3 sky = mix(skyLow, skyTop, pow(clamp(rf.y, 0.0, 1.0), 0.55));
  float toSun = max(dot(rf, sunDir), 0.0);
  sky += sunCol * (pow(toSun, 1100.0) * 42.0 + pow(toSun, 70.0) * 0.5) * air.w;
  vec3 col = mix(floorCol, sky, fresnel);

  // The leaf itself.
  if (leafCover > 0.0) {
    vec2 ld2 = P.xz - pool.xy;
    float la = dot(ld2, sunAlong);
    float lr = length(vec2(la * sunLay.z, length(ld2 - la * sunAlong)));
    float leafLit = 1.0 - smoothstep(pool.z - pool.w, pool.z + pool.w, lr);
    float t = clamp(leafAlong, 0.0, 1.0);
    float blade = step(0.0, leafAlong);
    float rib = exp(-pow(leafAcross / 0.1, 2.0));
    float veins = smoothstep(0.55, 1.0, 0.5 + 0.5 * sin(t * 58.0 - abs(leafAcross) * 8.0));
    vec3 base = uLeafCol * mix(0.84, 1.16, t) * (1.0 + 0.14 * leafAcross);
    base *= 1.0 - 0.3 * rib - 0.07 * veins * (1.0 - rib);
    base *= 1.0 - 0.28 * smoothstep(0.72, 1.0, abs(leafAcross));
    base = mix(uLeafCol * 0.55, base, blade);
    vec3 sunOnLeaf = sunCol * (air.w * leafLit);
    vec3 leafCol = base * (ambCol * 1.05 + sunOnLeaf * 1.5);
    float sheenT = (leafAcross - 0.4) / 0.2;
    leafCol += sunOnLeaf * 0.2 * exp(-sheenT * sheenT) * blade;
    leafCol += glow * 0.12;
    col = mix(col, leafCol, leafCover);
  }

  vec3 display = pow(shoulder(max(col, 0.0)), vec3(0.4545));
  return vec4(mix(display, mistCol, mist), 1.0 - mist);
}

void main() {
  vec2 pix = gl_FragCoord.xy;
  bool daylight = uPortal == 0 && pix.y >= uDaylightCut;
  int view = daylight ? DAYLIGHT_VIEW : MAIN_VIEW;
  float alpha = 1.0;
  float water = 1.0;
  float recess = 1.0;
  vec3 reveal = uWallCol;

  if (uPortal == 1) {
    view = -1;
    float nearest = 1e9;
    for (int j = 0; j < DOORS; j++) {
      int i = uOrder[j];
      vec4 shape = uShape[i];
      if (shape.y < 0.004) continue;
      float d = sdArch(pix - uRect[i].xy, uRect[i].zw, shape.x);
      // The page cuts the opening itself. The margin keeps its edge covered when the page scrolls a frame ahead.
      if (d > shape.w || d >= nearest) continue;
      view = i;
      nearest = d;
      // The first in the order stands in front: inside it, nothing behind shows.
      if (j == 0 && d <= 0.0) break;
    }

    if (view >= 0) {
      vec4 shape = uShape[view];
      vec4 rect = uRect[view];
      vec2 p = pix - rect.xy;

      // The wall has depth: the far edge of the opening sits a little right of and below the near edge.
      float back = sdArch(p - vec2(shape.z, -shape.z), rect.zw, shape.x);
      alpha = shape.y;
      water = clamp(0.5 - back, 0.0, 1.0);
      recess = 1.0 - 0.1 * exp(back / max(shape.z * 1.6, 1.0));

      // Light off the water plays on the inside of the wall, and warms it.
      vec2 wu = pix / uRes.y * 1.7 + vec2(0.0, uTime * 0.011);
      float shimmer = ((textureLod(uWaveA1, wu, 1.0).z - 0.5) * uPhase.x + (textureLod(uWaveB1, wu, 1.0).z - 0.5) * uPhase.y) * PACK;
      float soffit = smoothstep(-0.2, 0.9, p.y / max(rect.w, 1.0));
      reveal = uWallCol * vec3(0.972, 0.966, 0.955) * (1.0 - 0.035 * soffit) * (1.0 + 0.028 * shimmer);
    }
  }

  vec3 col = uWallCol;
  float live = 0.0;
  if (view >= 0) {
    vec4 c = water > 0.0 ? shade(view, pix, daylight) : vec4(reveal, 1.0);
    vec3 inside = mix(reveal, c.rgb * mix(1.0, recess, c.a), water);
    col = mix(uWallCol, inside, alpha);
    live = alpha * max(c.a, 1.0 - water);
  }

  // Break up the 8-bit steps in the long gradients, without ever touching the page's own colour.
  float noise = texelFetch(uStone, ivec2(pix) & 255, 0).a - 0.5;
  col += noise * (1.5 / 255.0) * min(live * 6.0, 1.0);
  fragColor = vec4(col, 1.0);
}
`;
