import { useTexture } from "@react-three/drei";
import { Canvas, useStore, useThree, type RootState } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { isCompactDevice, prefersReducedMotion } from "@/lib/env";
import { gsap } from "@/lib/gsap";
import { page } from "@/scroll/page";
import { experience, useExperience } from "@/state/experience";

import { createDirector } from "./director";
import { createGovernor, type Governor, type Hint } from "./governor";
import { createWater } from "./water";
import { world } from "./world";

/** The symbol, as a distance field: how far every point of the floor is from the edge of the inlay. */
const SYMBOL_URL = "/gl/symbol-sdf-v2.png";
/** Below this share of a CSS pixel the inlay stops reading; the stage never draws coarser. */
const FLOOR = 0.6;
/** Device pixels the water may cost per frame. Every one of them runs the whole shader. */
const BUDGET = 3.2e6;
const BUDGET_COMPACT = 1.6e6;
/** Where one visit leaves what it learned about this device for the next. */
const HINT_KEY = "nurion:water:v2";
/** The longest the first frame waits for the display's own rate to be known, in milliseconds. */
const LISTEN = 1500;
/** How often a stage being let go of asks whether the GPU has finished with it, and how many times. */
const DRAIN_EVERY = 150;
const DRAIN_TRIES = 400;

useTexture.preload(SYMBOL_URL);

/**
 * Automated captures draw with a software rasteriser. They ask for the picture a GPU would give, at
 * whatever pace it comes, instead of the coarse one a slow device gets.
 */
function isCapture(): boolean {
  try {
    return window.sessionStorage.getItem("rorkQA") === "1";
  } catch {
    return false;
  }
}

function isSoftware(context: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  const info = context.getExtension("WEBGL_debug_renderer_info");
  const names = [String(context.getParameter(context.RENDERER))];
  if (info !== null) names.push(String(context.getParameter(info.UNMASKED_RENDERER_WEBGL)));
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(names.join(" "));
}

/** The stage's size in CSS pixels. */
function area(root: HTMLElement | null): number {
  const width = root?.offsetWidth || window.innerWidth;
  const height = root?.offsetHeight || window.innerHeight;
  return Math.max(1, width * height);
}

/** The finest resolution worth drawing at, for a stage of the given size. */
function finest(compact: boolean, root: HTMLElement | null): number {
  const fit = Math.sqrt((compact ? BUDGET_COMPACT : BUDGET) / area(root));
  const ratio = Math.max(0.75, Math.min(window.devicePixelRatio || 1, 2, fit));
  return Math.round(ratio * 100) / 100;
}

/** Device pixels in the finest picture: what a hint was learned for. */
function finestPixels(compact: boolean, root: HTMLElement | null): number {
  const ratio = finest(compact, root);
  return Math.round(area(root) * ratio * ratio);
}

/** What the last visit learned, if it was learned for a stage about this size. */
function readHint(pixels: number): Hint | null {
  try {
    const raw = window.localStorage.getItem(HINT_KEY);
    if (raw === null) return null;
    const kept: unknown = JSON.parse(raw);
    if (typeof kept !== "object" || kept === null) return null;
    const { share, cap, half, hz, pixels: measured } = kept as Record<string, unknown>;
    if (typeof share !== "number" || typeof cap !== "number" || typeof hz !== "number") return null;
    if (typeof half !== "boolean" || typeof measured !== "number") return null;
    if (!(share > 0 && share <= 1 && cap >= 0 && cap <= 2 && hz > 0)) return null;
    // A much larger or smaller stage is a different amount of work, and has to be measured afresh.
    if (Math.abs(measured - pixels) > pixels * 0.25) return null;
    return { share, cap, half, hz };
  } catch {
    return null;
  }
}

function writeHint(hint: Hint | null, pixels: number): void {
  if (hint === null) return;
  try {
    window.localStorage.setItem(HINT_KEY, JSON.stringify({ ...hint, pixels }));
  } catch {
    // Storage is off, or full: the next visit measures for itself.
  }
}

/**
 * A number that is different whenever the page has work of its own this frame: it has scrolled, or a door
 * is on its way. Frames drawn then are no measure of the water alone.
 */
function busyness(): number {
  const { travel } = world;
  if (travel.index < 0) return page.y;
  return (
    page.y +
    travel.left * 3 +
    travel.top * 5 +
    travel.width * 7 +
    travel.height * 11 +
    travel.dolly * 1000
  );
}

interface PoolProps {
  compact: boolean;
  onReady: () => void;
  onUnavailable: () => void;
  /** Decides the resolution from the pace the frames arrive at. Absent while a capture is being taken. */
  governor: { readonly current: Governor | null };
}

/**
 * The water itself: one triangle over the screen, drawn by one shader. Nothing here runs on React's
 * clock. The frame is drawn from GSAP's ticker, straight after the scroll position has moved, and only
 * when the director says the picture has changed.
 */
function Pool({ compact, onReady, onUnavailable, governor: governorOf }: PoolProps) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const store = useStore();
  const symbol = useTexture(SYMBOL_URL);
  const water = useMemo(
    () => createWater(gl, symbol, Math.min(8, gl.capabilities.getMaxAnisotropy()), compact),
    [symbol, gl, compact],
  );

  useEffect(
    () => () => {
      water.dispose();
      symbol.dispose();
      useTexture.clear(SYMBOL_URL);
    },
    [water, symbol],
  );

  useEffect(() => {
    const canvas = gl.domElement;
    const director = createDirector(water.uniforms, { compact });
    // With motion reduced the water is drawn only as the page scrolls, and little else is: those frames
    // are a fair measure of it.
    const reduced = prefersReducedMotion();
    let compiled = false;
    let lost = false;
    let alive = true;
    let now = 0;
    let warm = 0;
    let announced = false;
    let listened = 0;
    let giveUp = 0;
    /** When the page's clock last ran, and when the water was last drawn in an unbroken run, in milliseconds. */
    let ticked = -1;
    let drawnAt = -1;
    let busyWas = Number.NaN;
    /** The water is sitting this frame out. */
    let held = false;
    let introWas = experience.get().phase !== "ready";
    let timeline = true;
    let timelineWas = -1;

    // The frame's own time, which moves in whole frames of the display. GSAP's clock does not: it holds
    // back after a long frame, and a gap it has shortened is a late frame gone unseen.
    const stamp = (): number => {
      if (timeline) {
        const time = document.timeline?.currentTime;
        if (typeof time === "number" && time !== timelineWas) {
          timelineWas = time;
          return time;
        }
        // Not kept, or not moved once a frame, in this browser. Both clocks count from the same moment.
        timeline = false;
      }
      return performance.now();
    };

    gl.debug.onShaderError = (context, program, vertex, fragment) => {
      console.error(
        "Nurion water: the shader did not compile.",
        context.getProgramInfoLog(program),
        context.getShaderInfoLog(vertex),
        context.getShaderInfoLog(fragment),
      );
      experience.set({ glFailed: true });
    };

    // Compile ahead of the first visible water frame when the renderer supports it.
    const ready = (): void => {
      compiled = true;
    };
    const patience = window.setTimeout(ready, 4000);
    gl.compileAsync(scene, camera).then(ready, ready);

    // The net of light is drawn first, then the water that shows it.
    const draw = (): void => {
      water.light();
      gl.render(scene, camera);
    };

    const tick = (time: number): void => {
      now = time;
      const at = stamp();
      const gap = ticked < 0 ? 0 : at - ticked;
      ticked = at;
      const governor = governorOf.current;
      held = false;
      if (!announced) listened += gap;

      if (!alive || !compiled || lost || experience.get().glFailed) {
        drawnAt = -1;
        governor?.beat(gap, false);
        return;
      }

      // The water is judged against the display's own rate, which can only be learned from frames the
      // water has no part in. During the opening intro, skip the 1.5s silent wait so 3D water paints immediately.
      if (warm === 0 && governor !== null && governor.interval === 0 && listened < LISTEN && experience.get().phase === "ready") {
        governor.beat(gap, false);
        return;
      }

      // On a capped display, let the page have this frame unless the day/night seam moved.
      if (announced && drawnAt >= 0 && governor !== null && governor.skips(at - drawnAt) && !director.crossingFinale()) {
        held = true;
        governor.beat(gap, false);
        return;
      }

      const { size } = store.getState();
      const fresh = director.update(time, size.width, size.height, canvas.width, canvas.height, !announced);

      if (!fresh) {
        drawnAt = -1;
        governor?.beat(gap, false);
        return;
      }
      draw();
      governor?.beat(gap, true);

      // Leave the page's opaque fallbacks in place until the stage has drawn a valid picture.
      if (!announced) {
        warm += 1;
        const needed = experience.get().phase !== "ready" ? 1 : 3;
        if (warm >= needed && !experience.get().glFailed) {
          announced = true;
          onReady();
          window.dispatchEvent(new CustomEvent("nurion:water-ready"));
        }
        return;
      }

      // The pace is the time from one drawn frame to the next.
      // Never penalise the GPU during the opening intro while initial assets, fonts and intro SVG animate.
      const inIntro = experience.get().phase !== "ready";
      if (introWas && !inIntro) {
        introWas = false;
        drawnAt = -1;
        governor?.pause();
      } else {
        introWas = inIntro;
      }
      const busy = busyness();
      if (!inIntro && drawnAt >= 0 && world.intro >= 1) governor?.frame(at - drawnAt, !reduced && busy !== busyWas);
      drawnAt = at;
      busyWas = busy;
    };
    gsap.ticker.add(tick);

    /** What was being measured no longer holds: the picture changed size, or the stage was away. */
    const interrupt = (): void => {
      ticked = -1;
      drawnAt = -1;
      governorOf.current?.pause();
    };

    // R3F has just resized the drawing buffer, which empties it. Draw again before the browser paints.
    const unsubscribe = store.subscribe((state, before) => {
      if (state.size === before.size && state.viewport.dpr === before.viewport.dpr) return;
      interrupt();
      if (!compiled || lost || !announced) return;
      // A stage that has changed shape usually means the page has too: measure it before drawing.
      page.sync();
      if (director.update(now, state.size.width, state.size.height, canvas.width, canvas.height, true)) draw();
    });

    // The page changed shape after this frame's water was drawn. Draw it again where the page now stands.
    const unlate = page.late(() => {
      if (!alive || !compiled || lost || !announced || !director.behind() || (held && !director.crossingFinale())) return;
      const { size } = store.getState();
      if (director.update(now, size.width, size.height, canvas.width, canvas.height, true)) draw();
    });

    const onLost = (event: Event): void => {
      event.preventDefault();
      lost = true;
      announced = false;
      warm = 0;
      onUnavailable();
      // Browsers usually hand the context back. If this one does not, the page carries on without it.
      giveUp = window.setTimeout(() => experience.set({ glFailed: true }), 3000);
    };
    const onRestored = (): void => {
      window.clearTimeout(giveUp);
      lost = false;
      interrupt();
    };
    // A tab that comes back picks up where it left off, and the time it was away is not a late frame.
    const onVisible = (): void => {
      if (!document.hidden) interrupt();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      alive = false;
      window.clearTimeout(patience);
      window.clearTimeout(giveUp);
      gsap.ticker.remove(tick);
      unsubscribe();
      unlate();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      document.removeEventListener("visibilitychange", onVisible);
      director.dispose();
      if (announced) onUnavailable();
    };
  }, [gl, scene, camera, store, water, compact, onReady, onUnavailable, governorOf]);

  return <mesh geometry={water.geometry} material={water.material} frustumCulled={false} dispose={null} />;
}

/**
 * Waits until the GPU has drawn everything it was sent, then says so. Letting go of a context with frames
 * still queued blocks the page until they are done, and a device slow enough to be let go of can take
 * seconds over that: long enough to look like a crash.
 */
function Drain({ onDone }: { onDone: () => void }) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const context = gl.getContext();
    const modern = context instanceof WebGL2RenderingContext && !context.isContextLost() ? context : null;
    const fence = modern === null ? null : modern.fenceSync(modern.SYNC_GPU_COMMANDS_COMPLETE, 0);
    modern?.flush();

    let timer = 0;
    let tries = 0;
    const ask = (): void => {
      const idle =
        modern === null ||
        fence === null ||
        modern.isContextLost() ||
        modern.getSyncParameter(fence, modern.SYNC_STATUS) === modern.SIGNALED;
      if (idle) {
        onDone();
        return;
      }
      tries += 1;
      // Still busy after a minute: the stage stays where it is, unseen and idle, which costs nothing.
      if (tries < DRAIN_TRIES) timer = window.setTimeout(ask, DRAIN_EVERY);
    };
    // A fence is never reported as passed in the task that set it.
    timer = window.setTimeout(ask, DRAIN_EVERY);

    return () => {
      window.clearTimeout(timer);
      if (modern !== null && fence !== null && !modern.isContextLost()) modern.deleteSync(fence);
    };
  }, [gl, onDone]);

  return null;
}

/** The canvas and its governor. `onGone` is called when a failed stage can be taken out of the page. */
function Water({ onGone }: { onGone: () => void }) {
  const failed = useExperience((state) => state.glFailed);
  const rootRef = useRef<HTMLDivElement>(null);
  const [compact] = useState(isCompactDevice);
  const [capture] = useState(isCapture);
  const [dpr, setDpr] = useState(() => finest(compact, null));
  const governor = useRef<Governor | null>(null);
  /** Drawn without a GPU, and not for a capture: the coarsest picture is the only one worth asking for. */
  const software = useRef(false);

  /** The resolution to return to when the stage changes shape. */
  const settle = useCallback((): void => {
    if (experience.get().glFailed) return;
    const top = software.current ? FLOOR : finest(compact, rootRef.current);
    setDpr(governor.current === null ? top : governor.current.fit(top));
  }, [compact]);

  useEffect(() => {
    settle();
    let timer = 0;
    const onResize = (): void => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, 180);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [settle]);

  const handleCreated = useCallback(
    (state: RootState): void => {
      software.current = !capture && isSoftware(state.gl.getContext());
      // A capture asks for the picture a GPU would give, at whatever pace it comes: nothing governs it.
      if (!capture && governor.current === null) {
        const root = rootRef.current;
        governor.current = createGovernor({
          top: software.current ? FLOOR : finest(compact, root),
          floor: FLOOR,
          hint: software.current ? null : readHint(finestPixels(compact, root)),
          onRatio: setDpr,
          // Temporary slow frames (page boot, video decode, map iframe) clamp to the coarsest ratio
          // instead of permanently unmounting the 3D water and Finale animation for the whole session.
          onHopeless: () => setDpr(FLOOR),
        });
      }
      settle();
    },
    [capture, compact, settle],
  );

  // What this visit learned is kept as the page is put away, which is the last moment a page is sure of.
  useEffect(() => {
    const keep = (): void => {
      if (governor.current === null || software.current) return;
      writeHint(governor.current.remember(), finestPixels(compact, rootRef.current));
    };
    const onHidden = (): void => {
      if (document.hidden) keep();
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", keep);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", keep);
    };
  }, [compact]);

  const handleReady = useCallback((): void => {
    rootRef.current?.setAttribute("data-ready", "true");
    experience.set({ glReady: true });
  }, []);

  const handleUnavailable = useCallback((): void => {
    rootRef.current?.removeAttribute("data-ready");
    if (experience.get().glReady) experience.set({ glReady: false });
  }, []);

  return (
    <div ref={rootRef} className="gl-root" aria-hidden="true">
      <Canvas
        frameloop="never"
        flat
        dpr={dpr}
        gl={{ antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" }}
        resize={{ scroll: false }}
        style={{ pointerEvents: "none" }}
        onCreated={handleCreated}
      >
        {failed ? (
          <Drain onDone={onGone} />
        ) : (
          <Suspense fallback={null}>
            <Pool compact={compact} onReady={handleReady} onUnavailable={handleUnavailable} governor={governor} />
          </Suspense>
        )}
      </Canvas>
    </div>
  );
}

/**
 * The WebGL canvas inside the pinned backdrop: a pool of water, with the symbol set into its floor.
 * Loaded lazily, drawn only while one of its scenes is on screen and the tab is visible, and adaptive in
 * resolution: it starts within a pixel budget, and its governor finds the finest picture the device can
 * draw at the display's own rate, whatever that rate is. It hands over to the page's still fallbacks if
 * even the coarsest picture is too much. A stage that has failed stops drawing at once and leaves the
 * page when the GPU is idle; one that failed before it was built is never built.
 */
export default function Stage() {
  const [gone, setGone] = useState(() => experience.get().glFailed);
  const leave = useCallback(() => setGone(true), []);
  return gone ? null : <Water onGone={leave} />;
}
