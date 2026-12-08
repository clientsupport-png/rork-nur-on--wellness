// What the page costs the main thread, and how evenly its frames come, in headless Chromium.
//
//   node scripts/perf.mjs <url> [--size laptop|desktop|wide|mobile|tablet|WxH]
//                               [--scenario scroll|load|doors|booking|menu]
//                               [--gl stub|real] [--throttle 4] [--seconds 14] [--from sel] [--to sel]
//                               [--qa] [--reduced] [--trace file.json] [--profile] [--profile-window ms]
//                               [--stacks]
//
// scroll            The whole page under an evenly turned wheel (a finger, at the touch sizes).
// load              From the first request until the loader has gone.
// doors|booking|menu  Something opens over the page and closes again: a door's room, the consultation
//                   drawer, the small-screen menu. The tap that opens it is where a hitch is felt most.
//
// --gl stub   The water's draw calls do nothing, so frames come at the display's pace and what is measured
//             is the main thread alone: script, style, layout and paint. This is the default.
// --gl real   The water is drawn by the software rasteriser. Its frame rate says nothing about a GPU.
// --throttle  CPU slowdown applied to the page's main thread. 4 is a mid-range phone, 6 a slow one.
// --qa        Sets `rorkQA`, which holds the water at its finest picture and switches its governor off.
// --from/--to Scroll between two elements instead of over the whole page.
// --profile   Also samples the script, and names the functions that took the time. Point it at an unminified
//             build (`bunx vite build --minify false --outDir <somewhere outside the project>`) to read them.
// --profile-window  With --profile: count only the busiest stretch of this many milliseconds (the tap that
//             opens something, say) instead of the whole run.
//
// Prints JSON. Nothing here can say how fast a real GPU draws the water: only a recording on a device can.
import { writeFile } from "node:fs/promises";

const args = process.argv.slice(2);
const url = args.shift();
if (!url || !URL.canParse(url)) throw new Error("Usage: node scripts/perf.mjs <url> [options]");

const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};
const flag = (name) => args.includes(`--${name}`);

const SIZES = {
  desktop: { width: 1440, height: 900 },
  laptop: { width: 1280, height: 720 },
  wide: { width: 1920, height: 1080 },
  mobile: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
};
const sizeName = option("size", "laptop");
const viewport = SIZES[sizeName] ?? (() => {
  const [width, height] = sizeName.split("x").map(Number);
  return { width, height };
})();
const touch = viewport.width < 900;
const scenario = option("scenario", "scroll");

/** What opens over the page: where to stand, what to press, what closes it, and how long each takes to settle. */
const OVERLAYS = {
  doors: { at: "#explore", shift: 0.35, open: ["button.door"], close: ".room__close", hold: 2600, after: 2400 },
  booking: { open: [".nav__book", ".hero .btn"], close: ".drawer .close", hold: 1800, after: 1600 },
  menu: { open: [".nav__toggle"], close: ".menu .close", hold: 1800, after: 1600 },
};
if (!["scroll", "load", ...Object.keys(OVERLAYS)].includes(scenario)) throw new Error(`perf: no scenario called "${scenario}"`);
const glMode = option("gl", "stub");
const throttle = Number(option("throttle", 4));
const seconds = Number(option("seconds", 14));
const from = option("from", "");
const to = option("to", "");
const traceFile = option("trace", "");
const profiling = flag("profile");
const profileWindow = Number(option("profile-window", 0));

const { chromium } = await import(process.env.RORK_PLAYWRIGHT_MODULE ?? "/usr/local/lib/node_modules/playwright/index.mjs");
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"],
});

const SCRIPT = new Set([
  "FunctionCall", "EvaluateScript", "v8.compile", "v8.compileModule", "v8.evaluateModule", "v8.run", "TimerFire",
  "EventDispatch", "FireAnimationFrame", "RunMicrotasks", "MinorGC", "MajorGC", "V8.GC_SCAVENGER",
  "V8.GC_MARK_COMPACTOR", "V8.GCScavenger", "V8.GCIncrementalMarking", "FireIdleCallback", "v8.callFunction",
  "BlinkGC.AtomicPhase", "V8.DeoptimizeCode", "v8.produceCache", "v8.parseOnBackground", "CppGC.IncrementalSweep",
]);
const STYLE = new Set(["UpdateLayoutTree", "RecalculateStyles", "ParseAuthorStyleSheet", "ScheduleStyleRecalculation"]);
const LAYOUT = new Set(["Layout", "InvalidateLayout", "IntersectionObserverController::computeIntersections", "HitTest"]);
const PAINT = new Set([
  "Paint", "PrePaint", "UpdateLayer", "UpdateLayerTree", "Layerize", "Commit", "CompositeLayers", "PaintImage",
  "Decode Image", "ImageDecodeTask", "Decode LazyPixelRef", "Draw LazyPixelRef",
]);
const categoryOf = (name) =>
  SCRIPT.has(name) ? "script" : STYLE.has(name) ? "style" : LAYOUT.has(name) ? "layout" : PAINT.has(name) ? "paint" : "other";

const round = (value, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;
const percentile = (sorted, p) => (sorted.length === 0 ? 0 : sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))]);

/** Self time by kind of work on the page's main thread, between the two marks. */
function analyse(trace) {
  const events = trace.traceEvents ?? trace;
  // The page's main thread is the renderer main thread that ran the most animation frames.
  const counts = new Map();
  for (const event of events) {
    if (event.name !== "FireAnimationFrame" && event.name !== "FunctionCall") continue;
    const key = `${event.pid}:${event.tid}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let main = "";
  let most = 0;
  for (const [key, count] of counts) {
    if (count > most) {
      most = count;
      main = key;
    }
  }

  let begin = -Infinity;
  let end = Infinity;
  for (const event of events) {
    if (event.name === "perf:start") begin = event.ts;
    if (event.name === "perf:end") end = event.ts;
  }

  const mine = events
    .filter((event) => event.ph === "X" && typeof event.dur === "number" && `${event.pid}:${event.tid}` === main)
    .filter((event) => event.ts + event.dur > begin && event.ts < end)
    .sort((a, b) => a.ts - b.ts || b.dur - a.dur);

  const self = { script: 0, style: 0, layout: 0, paint: 0, other: 0 };
  const byName = new Map();
  const stack = [];
  const frameTasks = [];
  const calls = [];
  let frames = 0;
  let styleElements = 0;
  let layouts = 0;
  let forced = 0;
  let forcedTime = 0;

  const close = (entry) => {
    const kind = categoryOf(entry.event.name);
    self[kind] += entry.self;
    byName.set(entry.event.name, (byName.get(entry.event.name) ?? 0) + entry.self);
  };

  for (const event of mine) {
    while (stack.length > 0 && stack[stack.length - 1].end <= event.ts) close(stack.pop());
    if (stack.length > 0) stack[stack.length - 1].self -= event.dur;
    const entry = { event, end: event.ts + event.dur, self: event.dur, frame: false };
    stack.push(entry);

    // Several callbacks share one frame: the frame is the task that ran them.
    if (event.name === "FireAnimationFrame" && !stack[0].frame) {
      stack[0].frame = true;
      frames += 1;
      frameTasks.push(stack[0].event.dur / 1000);
    }
    if (event.name === "UpdateLayoutTree") styleElements += event.args?.elementCount ?? 0;
    if (event.name === "Layout") layouts += 1;
    if (event.name === "Layout" || event.name === "UpdateLayoutTree") {
      // Style or layout asked for by script, in the middle of its work.
      if (stack.some((above) => above.event.name === "FunctionCall" || above.event.name === "FireAnimationFrame")) {
        forced += 1;
        forcedTime += event.dur / 1000;
      }
    }
    if ((event.name === "FunctionCall" || event.name === "EvaluateScript" || event.name === "v8.compile") && event.dur > 30_000) {
      const data = event.args?.data ?? {};
      calls.push({
        ms: round(event.dur / 1000, 0),
        what: event.name,
        fn: data.functionName || undefined,
        at: `${String(data.url ?? "").split("/").pop()}:${data.lineNumber ?? ""}:${data.columnNumber ?? ""}`,
      });
    }
  }
  while (stack.length > 0) close(stack.pop());

  const perFrame = (value) => round(value / 1000 / Math.max(1, frames), 3);
  frameTasks.sort((a, b) => a - b);
  const top = [...byName.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);

  return {
    frames,
    mainPerFrameMs: {
      script: perFrame(self.script),
      style: perFrame(self.style),
      layout: perFrame(self.layout),
      paint: perFrame(self.paint),
      other: perFrame(self.other),
      total: perFrame(self.script + self.style + self.layout + self.paint + self.other),
    },
    mainTotalMs: Object.fromEntries(Object.entries(self).map(([key, value]) => [key, round(value / 1000, 0)])),
    frameTaskMs: {
      p50: round(percentile(frameTasks, 0.5)),
      p95: round(percentile(frameTasks, 0.95)),
      p99: round(percentile(frameTasks, 0.99)),
      max: round(frameTasks[frameTasks.length - 1] ?? 0),
      over8: frameTasks.filter((value) => value > 8.3).length,
      over16: frameTasks.filter((value) => value > 16.7).length,
    },
    styleElementsPerFrame: round(styleElements / Math.max(1, frames), 1),
    layoutsPerFrame: round(layouts / Math.max(1, frames), 2),
    forced: { count: forced, perFrameMs: perFrame(forcedTime * 1000) },
    topSelfMs: Object.fromEntries(top.map(([name, value]) => [name, round(value / 1000, 0)])),
    longCalls: calls.sort((a, b) => b.ms - a.ms).slice(0, 8),
  };
}

/** Which functions the script's time went to: their own time, and the time of everything they called. */
function readProfile(profile, windowMs = 0) {
  const nodes = new Map(profile.nodes.map((node) => [node.id, node]));
  const count = profile.samples.length;
  let from = 0;
  let until = count;
  let window = null;
  if (windowMs > 0) {
    // The stretch of this length in which the page was busiest: where a tap or an arrival was paid for.
    const times = new Array(count);
    const busy = new Array(count);
    let clock = 0;
    for (let index = 0; index < count; index += 1) {
      clock += profile.timeDeltas[index] ?? 0;
      times[index] = clock;
      busy[index] = nodes.get(profile.samples[index])?.callFrame.functionName === "(idle)" ? 0 : (profile.timeDeltas[index] ?? 0);
    }
    let most = -1;
    let sum = 0;
    let left = 0;
    for (let right = 0; right < count; right += 1) {
      sum += busy[right];
      while (times[right] - times[left] > windowMs * 1000) {
        sum -= busy[left];
        left += 1;
      }
      if (sum > most) {
        most = sum;
        from = left;
        until = right + 1;
      }
    }
    window = { lengthMs: windowMs, atMs: round((times[from] ?? 0) / 1000, 0), busyMs: round(most / 1000, 0) };
  }
  const own = new Map();
  for (let index = from; index < until; index += 1) {
    const id = profile.samples[index];
    own.set(id, (own.get(id) ?? 0) + (profile.timeDeltas[index] ?? 0));
  }
  const label = (node) => {
    const frame = node.callFrame;
    const file = String(frame.url ?? "").split("/").pop();
    return `${frame.functionName || "(anonymous)"} ${file}:${frame.lineNumber + 1}`;
  };
  const self = new Map();
  const whole = new Map();
  const walk = (node, above) => {
    const name = label(node);
    let total = own.get(node.id) ?? 0;
    const within = above.has(name);
    if (!within) above.add(name);
    for (const child of node.children ?? []) total += walk(nodes.get(child), above);
    if (!within) {
      above.delete(name);
      whole.set(name, (whole.get(name) ?? 0) + total);
    }
    self.set(name, (self.get(name) ?? 0) + (own.get(node.id) ?? 0));
    return total;
  };
  walk(profile.nodes[0], new Set());
  const top = (map, count) =>
    Object.fromEntries(
      [...map.entries()]
        .filter(([name]) => !name.startsWith("(root)") && !name.startsWith("(idle)"))
        .sort((a, b) => b[1] - a[1])
        .slice(0, count)
        .map(([name, value]) => [name, round(value / 1000, 0)]),
    );
  return { ...(window ? { window } : {}), selfMs: top(self, Number(process.env.PROF_SELF ?? 34)), wholeMs: top(whole, Number(process.env.PROF_WHOLE ?? 44)) };
}

const report = { scenario, size: sizeName, viewport, gl: glMode, throttle, console: [], pageErrors: [] };

try {
  const context = await browser.newContext({
    viewport,
    isMobile: touch,
    hasTouch: touch,
    deviceScaleFactor: touch ? 2 : 1,
    reducedMotion: flag("reduced") ? "reduce" : "no-preference",
  });
  if (flag("qa") || glMode === "real") {
    await context.addInitScript(() => {
      try {
        sessionStorage.setItem("rorkQA", "1");
      } catch {
        /* storage may be unavailable */
      }
    });
  }
  if (glMode === "stub") {
    await context.addInitScript(() => {
      const proto = window.WebGL2RenderingContext?.prototype;
      if (!proto) return;
      for (const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements", "generateMipmap"]) {
        proto[name] = function stub() {};
      }
    });
  }
  await context.addInitScript(() => {
    const perf = { gaps: [], long: [], on: true, draws: 0 };
    window.__perf = perf;
    let last = 0;
    const loop = (time) => {
      if (perf.on && last > 0) perf.gaps.push(time - last);
      last = time;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) perf.long.push([Math.round(entry.startTime), Math.round(entry.duration)]);
      }).observe({ type: "longtask", buffered: true });
    } catch {
      /* no long task timing here */
    }
  });

  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") report.console.push(message.text().slice(0, 300));
  });
  page.on("pageerror", (error) => report.pageErrors.push(String(error).slice(0, 300)));
  const client = await context.newCDPSession(page);
  if (throttle > 1) await client.send("Emulation.setCPUThrottlingRate", { rate: throttle });

  const categories = ["devtools.timeline", "disabled-by-default-devtools.timeline", "blink.user_timing", "v8"];
  // Who dirtied the styles and who asked for them back: slower to record, so only on request.
  if (flag("stacks")) categories.push("disabled-by-default-devtools.timeline.stack", "disabled-by-default-devtools.timeline.invalidationTracking", "blink.animations");
  const startProfile = async () => {
    if (!profiling) return;
    await client.send("Profiler.enable");
    await client.send("Profiler.setSamplingInterval", { interval: 250 });
    await client.send("Profiler.start");
  };
  const stopProfile = async () => {
    if (!profiling) return;
    const { profile } = await client.send("Profiler.stop");
    report.profile = readProfile(profile, profileWindow);
  };
  const untilReady = async () => {
    await page
      .waitForFunction(() => document.documentElement.dataset.phase === "ready", null, { timeout: 90_000 })
      .catch(() => report.console.push("perf: the page never reached data-phase=ready"));
  };
  const collect = async () => {
    const stats = await page.evaluate(() => {
      const perf = window.__perf;
      perf.on = false;
      const root = document.querySelector(".gl-root");
      const canvas = root?.querySelector("canvas");
      return {
        gaps: perf.gaps,
        long: perf.long,
        water: canvas ? `${canvas.width}x${canvas.height}` : null,
        classes: document.documentElement.className,
      };
    });
    const gaps = stats.gaps.slice().sort((a, b) => a - b);
    const total = stats.gaps.reduce((sum, gap) => sum + gap, 0);
    const base = percentile(gaps, 0.2) || 16.7;
    report.water = stats.water;
    report.classes = stats.classes;
    report.rafFrames = gaps.length;
    report.rafFps = round(gaps.length / Math.max(0.001, total / 1000), 1);
    report.gapMs = {
      p50: round(percentile(gaps, 0.5), 1),
      p95: round(percentile(gaps, 0.95), 1),
      p99: round(percentile(gaps, 0.99), 1),
      max: round(gaps[gaps.length - 1] ?? 0, 1),
      missed: stats.gaps.filter((gap) => gap > base * 1.5).length,
    };
    return stats;
  };

  if (scenario === "load") {
    await browser.startTracing(page, { categories });
    await startProfile();
    const started = Date.now();
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await untilReady();
    report.readyAfterMs = Date.now() - started;
    await page.waitForTimeout(1500);
    await stopProfile();
    const stats = await collect();
    const trace = JSON.parse((await browser.stopTracing()).toString());
    if (traceFile) await writeFile(traceFile, JSON.stringify(trace));
    Object.assign(report, analyse(trace));
    report.longTasks = stats.long;
    report.blockingMs = stats.long.reduce((sum, [, duration]) => sum + Math.max(0, duration - 50), 0);
    report.longestTaskMs = stats.long.reduce((most, [, duration]) => Math.max(most, duration), 0);
  } else {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await untilReady();
    await page.waitForTimeout(2600);

    const overlay = OVERLAYS[scenario];
    if (overlay) {
      const place = from || overlay.at;
      if (place) {
        await page.evaluate(
          ([selector, shift]) => {
            const element = document.querySelector(selector);
            if (element) window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY + window.innerHeight * shift);
          },
          [place, overlay.shift ?? 0],
        );
        await page.waitForTimeout(1800);
      }
      // The first of these on screen is the one a reader would press.
      let opener = null;
      for (const selector of overlay.open) {
        const candidate = page.locator(selector).first();
        if (await candidate.isVisible().catch(() => false)) {
          opener = candidate;
          break;
        }
      }
      if (opener === null) throw new Error(`perf: nothing to open for "${scenario}" at this size (${overlay.open.join(", ")})`);
      await page.evaluate(() => {
        window.__perf.gaps.length = 0;
        window.__perf.long.length = 0;
        window.__perf.on = true;
      });
      await browser.startTracing(page, { categories });
      await startProfile();
      await page.evaluate(() => performance.mark("perf:start"));
      await opener.click({ timeout: 20_000 });
      await page.waitForTimeout(overlay.hold);
      await page.locator(overlay.close).click({ timeout: 20_000 });
      await page.waitForTimeout(overlay.after);
      await page.evaluate(() => performance.mark("perf:end"));
      await stopProfile();
    } else {
      const range = await page.evaluate(
        ([start, finish]) => {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          const top = (selector, fallback) => {
            const element = selector ? document.querySelector(selector) : null;
            return element ? Math.max(0, Math.min(max, element.getBoundingClientRect().top + window.scrollY)) : fallback;
          };
          return { begin: top(start, 0), end: top(finish, max), max };
        },
        [from, to],
      );
      report.range = range;
      if (range.begin > 0) {
        await page.evaluate((top) => window.scrollTo(0, top), range.begin);
        await page.waitForTimeout(1500);
      }
      await page.evaluate(() => {
        window.__perf.gaps.length = 0;
        window.__perf.long.length = 0;
        window.__perf.on = true;
      });
      await browser.startTracing(page, { categories });
      await startProfile();
      await page.evaluate(() => performance.mark("perf:start"));

      const distance = range.end - range.begin;
      if (touch) {
        // A finger on glass, flick after flick: the compositor scrolls, and the page hears about it afterwards.
        // (`Input.synthesizeScrollGesture` only taps here, so the touches are sent one by one.)
        const x = Math.round(viewport.width / 2);
        const high = Math.round(viewport.height * 0.16);
        const low = Math.round(viewport.height * 0.86);
        const until = Date.now() + seconds * 1000;
        let flicks = 0;
        while (Date.now() < until) {
          await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: low }] });
          for (let step = 1; step <= 12; step += 1) {
            await client.send("Input.dispatchTouchEvent", {
              type: "touchMove",
              touchPoints: [{ x, y: Math.round(low + ((high - low) * step) / 12) }],
            });
            await page.waitForTimeout(14);
          }
          await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
          flicks += 1;
          await page.waitForTimeout(60);
          const top = await page.evaluate(() => window.scrollY);
          if (top >= range.end - 4) break;
        }
        report.flicks = flicks;
        await page.waitForTimeout(700);
      } else {
        // A wheel, turned evenly: one notch a frame, through the page's own smooth scrolling.
        await page.evaluate(
          ([total, time]) =>
            new Promise((resolve) => {
              const began = performance.now();
              let sent = 0;
              const step = (now) => {
                const want = Math.min(total, ((now - began) / (time * 1000)) * total);
                const delta = want - sent;
                sent = want;
                if (delta > 0) window.dispatchEvent(new WheelEvent("wheel", { deltaY: delta, deltaMode: 0, bubbles: true, cancelable: true }));
                if (want >= total) setTimeout(resolve, 900);
                else requestAnimationFrame(step);
              };
              requestAnimationFrame(step);
            }),
          [distance, seconds],
        );
      }
      await page.evaluate(() => performance.mark("perf:end"));
      await stopProfile();
      report.scrolledTo = await page.evaluate(() => Math.round(window.scrollY));
    }

    const stats = await collect();
    const trace = JSON.parse((await browser.stopTracing()).toString());
    if (traceFile) await writeFile(traceFile, JSON.stringify(trace));
    Object.assign(report, analyse(trace));
    report.longTasks = stats.long.slice(0, 12);
  }
} finally {
  await browser.close().catch(() => {});
}

console.log(JSON.stringify(report, null, 1));
