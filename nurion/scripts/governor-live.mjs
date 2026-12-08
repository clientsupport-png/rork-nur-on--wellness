// Watches the water's governor at work in a real page.
//
//   node scripts/governor-live.mjs <url> [--size 1024x640] [--scale 1.5] [--seconds 40] [--visits 2]
//                                        [--hint '{"share":0.6,"cap":0.6,"half":false,"hz":60,"pixels":1460160}']
//
// Headless Chromium draws WebGL in software, which the stage recognises and answers with its coarsest
// picture straight away. This script hides that from the page, so the page meets what looks like a GPU far
// too slow for it: the governor should step the picture down and, if even the coarsest is not worth
// watching, hand over to the stills. It then reloads, to see what the first visit left for the second.
// --hint puts something in the page's storage beforehand, as an earlier visit would have: the picture
// should then be at that size before the loader lifts.
//
// Prints JSON: the canvas size over time for both visits, what was kept, and anything the console said.
// This checks the wiring. It says nothing about how any real device performs.
const args = process.argv.slice(2);
const url = args.shift();
if (!url || !URL.canParse(url)) throw new Error("Usage: node scripts/governor-live.mjs <url> [options]");

const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};
const [width, height] = option("size", "1024x640").split("x").map(Number);
const scale = Number(option("scale", 1.5));
const seconds = Number(option("seconds", 40));
const visits = Number(option("visits", 2));
const hint = option("hint", "");

const { chromium } = await import(process.env.RORK_PLAYWRIGHT_MODULE ?? "/usr/local/lib/node_modules/playwright/index.mjs");
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"],
});
const report = { viewport: { width, height, scale }, visits: [], console: [], pageErrors: [] };

/** The canvas size every half second, until the stage has left or the time is up. */
async function watch(page, limit) {
  const seen = [];
  const started = Date.now();
  let last = "";
  while (Date.now() - started < limit * 1000) {
    const state = await page.evaluate(() => {
      const canvas = document.querySelector(".gl-root canvas");
      return {
        canvas: canvas === null ? "none" : `${canvas.width}x${canvas.height}`,
        ready: document.querySelector(".gl-root")?.getAttribute("data-ready") === "true",
        stills: document.documentElement.classList.contains("no-webgl"),
        phase: document.documentElement.dataset.phase ?? "",
      };
    });
    const line = `${state.canvas} ${state.ready ? "ready" : "waiting"} ${state.phase}${state.stills ? " stills" : ""}`;
    if (line !== last) {
      seen.push({ at: Number(((Date.now() - started) / 1000).toFixed(1)), state: line });
      last = line;
    }
    if (state.stills && state.canvas === "none") break;
    await page.waitForTimeout(500);
  }
  return seen;
}

try {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
  await context.addInitScript(() => {
    const RENDERER = 0x1f01;
    const UNMASKED_RENDERER = 0x9246;
    for (const kind of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
      if (kind === undefined) continue;
      const original = kind.prototype.getParameter;
      kind.prototype.getParameter = function getParameter(name) {
        if (name === RENDERER || name === UNMASKED_RENDERER) return "Model GPU";
        return original.call(this, name);
      };
    }
  });
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") {
      report.console.push(`${message.type()}: ${message.text().slice(0, 200)}`);
    }
  });
  page.on("pageerror", (error) => report.pageErrors.push(String(error).slice(0, 300)));

  if (hint !== "") {
    await page.goto(url, { waitUntil: "commit" });
    await page.evaluate((value) => window.localStorage.setItem("nurion:water", value), hint);
  }

  for (let visit = 1; visit <= visits; visit += 1) {
    const name = `visit ${visit}`;
    await page.goto(url, { waitUntil: "domcontentloaded" });
    const kept = await page.evaluate(() => window.localStorage.getItem("nurion:water"));
    const seen = await watch(page, visit === 1 ? seconds : Math.min(seconds, 20));
    // What a page being put away would keep.
    await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
    const left = await page.evaluate(() => window.localStorage.getItem("nurion:water"));
    report.visits.push({ name, found: kept, seen, left });
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify(report, null, 1));
