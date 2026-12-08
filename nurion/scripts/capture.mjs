// Visual check of the built site in headless Chromium (software WebGL).
//
//   node scripts/capture.mjs <url> [--size desktop|laptop|wide|mobile|short|WxH]
//                                  [--shots "hero=0;ideas=#explore@0.5;end=100%"]
//                                  [--loader 400,1600] [--frames 18] [--settle 700] [--probe "js"]
//                                  [--reduced] [--no-webgl] [--out dir]
//
// --no-webgl refuses the page a WebGL context, as an old or locked-down browser would: the page's own
// detection then has to find that out and fall back to its stills.
// A shot target is a pixel offset, a percentage of the scrollable height, or a CSS selector
// followed by an optional "@n" offset measured in viewport heights.
// Prints JSON: the screenshots written, console errors/warnings, overflow facts, and type that doesn't fit
// (an icon squeezed by the label beside it, a line cut off by its own box).
import { mkdir } from "node:fs/promises";
import path from "node:path";

const args = process.argv.slice(2);
const url = args.shift();
if (!url || !URL.canParse(url)) throw new Error("Usage: node scripts/capture.mjs <url> [options]");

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
  short: { width: 390, height: 664 },
  tablet: { width: 820, height: 1180 },
};

const sizeName = option("size", "desktop");
const viewport = SIZES[sizeName] ?? (() => {
  const [width, height] = sizeName.split("x").map(Number);
  return { width, height };
})();
const touch = viewport.width < 900;
const settle = Number(option("settle", 700));
const frames = Number(option("frames", 18));
/** A JavaScript expression evaluated in the page at every shot, e.g. to read state. */
const probe = option("probe", "");
const out = option("out", path.join("..", ".rork", "web-verification", `tour-${sizeName}`));
const shots = option("shots", "hero=0")
  .split(";")
  .filter(Boolean)
  .map((entry) => {
    const [name, ...rest] = entry.split("=");
    return { name, target: rest.join("=") };
  });
const loaderTimes = (option("loader", "") || "").split(",").filter(Boolean).map(Number);

const { chromium } = await import(process.env.RORK_PLAYWRIGHT_MODULE ?? "/usr/local/lib/node_modules/playwright/index.mjs");
await mkdir(out, { recursive: true });

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"],
});
const report = { size: sizeName, viewport, shots: [], probes: [], console: [], pageErrors: [] };

try {
  const context = await browser.newContext({
    viewport,
    isMobile: touch,
    hasTouch: touch,
    deviceScaleFactor: touch ? 2 : 1,
    reducedMotion: flag("reduced") ? "reduce" : "no-preference",
  });
  await context.addInitScript(() => {
    try {
      sessionStorage.setItem("rorkQA", "1");
    } catch {
      /* storage may be unavailable */
    }
  });
  if (flag("no-webgl")) {
    await context.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
        return /webgl/i.test(String(type)) ? null : original.call(this, type, ...rest);
      };
    });
  }
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") {
      report.console.push(`${message.type()}: ${message.text().slice(0, 600)}`);
    }
  });
  page.on("pageerror", (error) => report.pageErrors.push(String(error).slice(0, 600)));

  const started = Date.now();
  await page.goto(url, { waitUntil: "domcontentloaded" });

  for (const time of loaderTimes) {
    const remaining = time - (Date.now() - started);
    if (remaining > 0) await page.waitForTimeout(remaining);
    const file = path.join(out, `loader-${time}.png`);
    await page.screenshot({ path: file, timeout: 90_000 }).catch(() => undefined);
    report.shots.push({ name: `loader-${time}`, file });
  }

  await page
    .waitForFunction(() => document.documentElement.dataset.phase === "ready", null, { timeout: 25_000 })
    .catch(() => report.console.push("capture: the page never reached data-phase=ready"));
  report.readyAfterMs = Date.now() - started;
  await page.waitForTimeout(1600);

  report.gl = await page.evaluate(() => ({
    phase: document.documentElement.dataset.phase,
    classes: document.documentElement.className,
    canvas: !!document.querySelector(".gl-root canvas"),
    glReady: document.querySelector(".gl-root")?.getAttribute("data-ready") ?? null,
    scrollHeight: document.documentElement.scrollHeight,
  }));

  for (const shot of shots) {
    const y = await page.evaluate((target) => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (/^-?\d+(\.\d+)?$/.test(target)) return Number(target);
      if (/^\d+(\.\d+)?%$/.test(target)) return (max * parseFloat(target)) / 100;
      const [selector, offset = "0"] = target.split("@");
      const element = document.querySelector(selector);
      if (!element) return -1;
      const top = element.getBoundingClientRect().top + window.scrollY;
      return Math.max(0, Math.min(max, top + Number(offset) * window.innerHeight));
    }, shot.target);
    if (y < 0) {
      report.shots.push({ name: shot.name, error: `no element for ${shot.target}` });
      continue;
    }
    await page.evaluate((top) => window.scrollTo(0, top), y);
    // Software WebGL can drop to a frame a second: wait for frames, not just for time.
    await page
      .evaluate(
        (count) =>
          new Promise((resolve) => {
            let left = count;
            const step = () => (--left <= 0 ? resolve(null) : requestAnimationFrame(step));
            requestAnimationFrame(step);
            setTimeout(() => resolve(null), 40_000);
          }),
        frames,
      )
      .catch(() => undefined);
    await page.waitForTimeout(settle);
    if (probe) {
      const value = await page.evaluate(probe).catch((error) => `probe failed: ${String(error).slice(0, 200)}`);
      report.probes.push({ name: shot.name, value });
    }
    const file = path.join(out, `${shot.name}.png`);
    try {
      await page.screenshot({ path: file, timeout: 90_000 });
      report.shots.push({ name: shot.name, y: Math.round(y), file });
    } catch (error) {
      report.shots.push({ name: shot.name, y: Math.round(y), error: String(error).split("\n")[0] });
    }
    process.stderr.write(`shot ${shot.name} @ ${Math.round(y)}\n`);
  }

  report.overflow = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const wide = [];
    for (const element of document.querySelectorAll("body *")) {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && (rect.right > width + 1 || rect.left < -1)) {
        const style = getComputedStyle(element);
        if (style.position === "fixed") continue;
        wide.push(`${element.tagName.toLowerCase()}.${String(element.className).split(" ")[0]} ${Math.round(rect.left)}..${Math.round(rect.right)}`);
      }
      if (wide.length >= 12) break;
    }
    return { horizontal: document.documentElement.scrollWidth > width, scrollWidth: document.documentElement.scrollWidth, width, wide };
  });

  // A wider typeface shows up in two places first: an icon gives way to the label beside it, and a line is
  // cut off by a box that hides what doesn't fit. Boxes that mask moving lines on purpose are listed too.
  report.fit = await page.evaluate(() => {
    const name = (element) => `${element.tagName.toLowerCase()}.${String(element.getAttribute("class") ?? "").split(" ")[0]}`;
    const squeezed = [];
    for (const icon of document.querySelectorAll("svg[width]")) {
      const drawn = Number(icon.getAttribute("width"));
      const width = icon.getBoundingClientRect().width;
      if (drawn > 0 && width > 0 && width < drawn - 0.5) {
        squeezed.push(`${name(icon.parentElement ?? icon)} icon ${drawn} -> ${Math.round(width * 10) / 10}`);
      }
    }
    const cut = [];
    for (const element of document.querySelectorAll("h1, h2, h3, h4, p, li, a, button, label, dt, dd, figcaption, blockquote")) {
      if (element.clientWidth === 0 || getComputedStyle(element).overflowX === "visible") continue;
      if (element.scrollWidth > element.clientWidth + 1) {
        cut.push(`${name(element)} "${(element.textContent ?? "").trim().slice(0, 40)}" ${element.clientWidth} < ${element.scrollWidth}`);
      }
    }
    return { squeezed: squeezed.slice(0, 12), cut: cut.slice(0, 12) };
  });
} finally {
  await browser.close().catch(() => {});
}

console.log(JSON.stringify(report, null, 1));
