// Walks the interactive parts of the site in headless Chromium (software WebGL) and reports what happened.
//
//   node scripts/interact.mjs <url> [--mode desktop|mobile] [--only a,b,c] [--out dir] [--stills] [--scrollbars]
//
// Each step records the facts it observed and a screenshot. Nothing here asserts: read the report.
// The water is asked for as a GPU would draw it. With --stills the page is left to judge the software
// rasteriser for itself, which ends with it handing over to its still fallbacks: that path gets walked too.
// With --scrollbars the browser draws classic scrollbars that take up room, as Windows and Linux do.
// `lostWater` needs the dev server: it reaches into the running modules to take the water away mid-room.
import { mkdir } from "node:fs/promises";
import path from "node:path";

const args = process.argv.slice(2);
const url = args.shift();
if (!url || !URL.canParse(url)) throw new Error("Usage: node scripts/interact.mjs <url> [--mode desktop|mobile]");

const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};
const mode = option("mode", "desktop");
const only = (option("only", "") || "").split(",").filter(Boolean);
const out = option("out", path.join("..", ".rork", "web-verification", `interact-${mode}`));
const stills = args.includes("--stills");
const scrollbars = args.includes("--scrollbars");
const mobile = mode === "mobile";
const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 };

const { chromium } = await import(process.env.RORK_PLAYWRIGHT_MODULE ?? "/usr/local/lib/node_modules/playwright/index.mjs");
await mkdir(out, { recursive: true });

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"],
  // Headless Chromium hides its scrollbars unless told not to.
  ignoreDefaultArgs: scrollbars ? ["--hide-scrollbars"] : [],
});
const report = { mode, viewport, steps: [], console: [], pageErrors: [] };

const context = await browser.newContext({
  viewport,
  isMobile: mobile,
  hasTouch: mobile,
  deviceScaleFactor: mobile ? 2 : 1,
});
if (!stills) {
  await context.addInitScript(() => {
    try {
      window.sessionStorage.setItem("rorkQA", "1");
    } catch {
      // Storage is unavailable: the page decides for itself.
    }
  });
}
// `live` below reads the list of what the page loaded; the default list is too short for a dev server.
await context.addInitScript(() => performance.setResourceTimingBufferSize(4000));
const page = await context.newPage();
page.on("console", (message) => {
  if (message.type() === "error") report.console.push(message.text().slice(0, 400));
});
page.on("pageerror", (error) => report.pageErrors.push(String(error).slice(0, 400)));

const wait = (ms) => page.waitForTimeout(ms);
const shot = async (name) => {
  await page.screenshot({ path: path.join(out, `${name}.png`), timeout: 90_000 }).catch(() => undefined);
};
const facts = (expression) => page.evaluate(expression).catch((error) => `failed: ${String(error).slice(0, 160)}`);
const ready = async (target = url) => {
  await page.goto(target, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.dataset.phase === "ready", null, { timeout: 30_000 }).catch(() => undefined);
  await wait(1500);
};
const scrollTo = async (target) => {
  await page.evaluate((spec) => {
    const [selector, offset = "0"] = spec.split("@");
    const element = document.querySelector(selector);
    if (!element) return;
    const top = element.getBoundingClientRect().top + window.scrollY + Number(offset) * window.innerHeight;
    window.scrollTo(0, Math.max(0, top));
  }, target);
  await wait(1400);
};
/** A real click where the page allows one; otherwise the element's own click, and the report says so. */
const press = async (selector, nth = 0) => {
  const target = page.locator(selector).nth(nth);
  try {
    await (mobile ? target.tap({ timeout: 12_000 }) : target.click({ timeout: 12_000 }));
    return "pointer";
  } catch (error) {
    const done = await target.evaluate((element) => (element instanceof HTMLElement ? (element.click(), true) : false)).catch(() => false);
    return done ? `scripted (${String(error).split("\n")[0].slice(0, 90)})` : "missing";
  }
};
/**
 * An expression that imports one of the page's own modules, the very instance the page is running. The
 * dev server stamps a module's address once it has been edited, so asking for the plain path would load
 * a second copy with its own state: the address the page itself used is looked up instead.
 */
const live = (file) =>
  `import(performance.getEntriesByType("resource").map((entry) => entry.name).filter((name) => name.split("?")[0].endsWith(${JSON.stringify(file)})).pop() ?? ${JSON.stringify(file)})`;
const state = `({
  html: document.documentElement.className,
  dialog: [...document.querySelectorAll("[role='dialog']")].map((d) => (d.getAttribute("aria-label") || d.getAttribute("aria-labelledby") || d.className).slice(0, 40)),
  focus: document.activeElement ? (document.activeElement.getAttribute("aria-label") || document.activeElement.textContent || document.activeElement.tagName).trim().slice(0, 50) : null,
  y: Math.round(window.scrollY),
})`;

const steps = {
  async nav() {
    const atTop = await facts(`document.querySelector(".nav")?.dataset.hidden`);
    await page.evaluate(() => window.scrollTo(0, 1600));
    await wait(1300);
    const down = await facts(`document.querySelector(".nav")?.dataset.hidden`);
    await page.evaluate(() => window.scrollTo(0, 1350));
    await wait(1300);
    const up = await facts(`document.querySelector(".nav")?.dataset.hidden`);
    await shot("nav-up");
    await page.evaluate(() => window.scrollTo(0, 0));
    await wait(900);
    return { atTop, down, up };
  },

  async keyboard() {
    await page.keyboard.press("Tab");
    const first = await facts(state);
    await shot("tab-1");
    await page.keyboard.press("Tab");
    const second = await facts(state);
    return { first: first.focus, second: second.focus };
  },

  async booking() {
    // A phone's way in is the hero's own button, which is only there at the top of the page.
    if (mobile) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await wait(1200);
    }
    const how = await press(mobile ? ".hero .btn" : ".nav__book", mobile ? 1 : 0);
    await wait(1600);
    const open = await facts(state);
    await shot("booking");
    await page.keyboard.press("Escape");
    await wait(1300);
    const closed = await facts(state);
    return { how, open, closed };
  },

  async doors() {
    await scrollTo("[data-scene='doors']@0.25");
    const box = await page.locator(".door").first().boundingBox();
    let hover = null;
    if (box && !mobile) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.4, { steps: 4 });
      await wait(1500);
      hover = await facts(`({ cursor: document.querySelector(".cursor")?.dataset, label: document.querySelector(".cursor")?.textContent })`);
      await shot("door-hover");
    }
    const how = await press(".door", 1);
    // A software rasteriser can take several times as long over the same journey: wait for it to end.
    await page
      .waitForFunction(() => document.querySelector(".doors")?.dataset.state === "open", null, { timeout: 25_000, polling: 250 })
      .catch(() => undefined);
    // The room's words arrive one after another once it is open: the picture waits for the last of them.
    await page
      .waitForFunction(
        () => {
          const last = document.querySelector(".room__body > :last-child");
          return last !== null && getComputedStyle(last).opacity === "1";
        },
        null,
        { timeout: 25_000, polling: 250 },
      )
      .catch(() => undefined);
    await wait(1400);
    const edges = (selector) => `(() => { const r = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return r ? [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] : null; })()`;
    const open = await facts(`({ stage: document.querySelector(".doors")?.dataset.state, title: document.querySelector(".room h3, .room h2")?.textContent, page: document.body.clientWidth, arch: ${edges(".door__window[data-fixed='true']")}, close: ${edges(".room__close")}, words: ${edges(".room__body")}, ...${state} })`);
    await shot("room");
    await page.keyboard.press("Escape");
    await page
      .waitForFunction(() => document.querySelector(".doors")?.dataset.state === "closed", null, { timeout: 25_000, polling: 250 })
      .catch(() => undefined);
    await wait(1200);
    const closed = await facts(`({ stage: document.querySelector(".doors")?.dataset.state, ...${state} })`);
    await shot("room-closed");
    return { hover, how, open, closed };
  },

  async menu() {
    await scrollTo(".exp__controls@-0.25");
    const read = `({ current: [...document.querySelectorAll(".exp__jump")].map((b) => b.getAttribute("aria-current") || b.getAttribute("aria-pressed") || "-").join(""), progress: getComputedStyle(document.querySelector(".exp__progress")).getPropertyValue("--progress"), prevOff: document.querySelector("[aria-label='Earlier divisions']")?.getAttribute("aria-disabled"), nextOff: document.querySelector("[aria-label='Later divisions']")?.getAttribute("aria-disabled") })`;
    const before = await facts(read);
    const next = await press("[aria-label='Later divisions']");
    await wait(1400);
    const afterNext = await facts(read);
    const jump = await press(".exp__jump", 5);
    await wait(1600);
    const afterJump = await facts(read);
    await shot("menu-last");
    const details = await page.locator(".exp__row details").count();
    let opened = null;
    if (details > 0) {
      await press(".exp__jump", 0);
      await wait(1400);
      const summary = page.locator(".exp__row details summary").first();
      await summary.scrollIntoViewIfNeeded().catch(() => undefined);
      opened = await press(".exp__row details summary", 0);
      await wait(900);
      await shot("menu-details");
    }
    return { before, next, afterNext, jump, afterJump, details, opened };
  },

  async form() {
    await scrollTo("#contact .cf__submit@-0.7");
    const submit = await press("#contact button[type='submit']");
    await wait(1500);
    const box = (selector) => `(() => { const r = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return r ? [Math.round(r.top), Math.round(r.bottom)] : null; })()`;
    const errors = await facts(`({ errors: [...document.querySelectorAll("#contact .field__error")].map((e) => e.textContent), label: ${box("#contact .field__label")}, nav: ${box(".nav")}, navHidden: document.querySelector(".nav")?.dataset.hidden, ...${state} })`);
    await shot("form-errors");
    await page.locator("#contact input[autocomplete='name']").fill("Asha Verma");
    await page.locator("#contact input[autocomplete='tel']").fill("+91 98100 00000");
    await page.locator("#contact input[autocomplete='email']").fill("asha@example.com");
    await press("#contact .chip", 1);
    // The button is set on the foot of the screen first: its answer appears beneath it.
    await page.evaluate(() => {
      const button = document.querySelector("#contact button[type='submit']");
      if (button) window.scrollTo(0, window.scrollY + button.getBoundingClientRect().bottom - window.innerHeight + 4);
    });
    await wait(900);
    const again = await press("#contact button[type='submit']");
    await wait(1800);
    const sent = await facts(`({ status: document.querySelector("#contact .cf__status")?.textContent, statusBox: ${box("#contact .cf__status")}, viewport: window.innerHeight, sent: document.querySelector("#contact .cf")?.dataset.sent, errors: document.querySelectorAll("#contact .field__error").length })`);
    await shot("form-status");
    return { submit, errors, again, sent };
  },

  /**
   * The water gives out while a room is open. The page must land on its stills without losing its place,
   * without reflowing, without holding the main thread, and with the navigation in the state it was in.
   */
  async lostWater() {
    await scrollTo("[data-scene='doors']@0.25");
    const layout = `({
      nav: { ...document.querySelector(".nav")?.dataset },
      page: document.body.clientWidth,
      body: document.body.offsetHeight,
      stage: document.querySelector(".gl-root") !== null,
      arch: (() => { const r = document.querySelector(".door__window[data-fixed='true']")?.getBoundingClientRect(); return r ? [Math.round(r.left), Math.round(r.right)] : null; })(),
      close: (() => { const r = document.querySelector(".room__close")?.getBoundingClientRect(); return r ? [Math.round(r.left), Math.round(r.right)] : null; })(),
      ...${state},
    })`;
    const wired = await facts(`(() => {
      const seen = (window.__lost = { stalls: [] });
      // Anything that holds the main thread for a quarter of a second is worth knowing about.
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (entry.duration > 250) seen.stalls.push(Math.round(entry.duration));
      }).observe({ type: "longtask" });
      return "ok";
    })()`);
    const before = await facts(layout);
    const how = await press(".door", 0);
    await wait(2600);
    const room = await facts(layout);
    const taken = await facts(`(async () => {
      const { experience } = await ${live("/src/state/experience.ts")};
      experience.set({ glFailed: true });
      return experience.get().roomOpen ? "taken, room still open" : "taken, but this is not the page's own store";
    })()`);
    await wait(1200);
    const handedOver = await facts(layout);
    await shot("lost-room");
    // The stage leaves the page once the GPU has finished with it; under a software rasteriser that takes a while.
    const started = Date.now();
    await page.waitForFunction(() => document.querySelector(".gl-root") === null, null, { timeout: 60_000, polling: 500 }).catch(() => undefined);
    const retired = { after: Date.now() - started, ...(await facts(layout)) };
    await wait(1200);
    await page.keyboard.press("Escape");
    await wait(3000);
    const closed = await facts(layout);
    await shot("lost-closed");
    return { wired, how, before, room, taken, handedOver, retired, closed, seen: await facts(`window.__lost`) };
  },

  async mobileMenu() {
    await page.evaluate(() => window.scrollTo(0, 0));
    await wait(700);
    const how = await press(".nav__toggle");
    await wait(1700);
    const open = await facts(state);
    await shot("mobile-menu");
    const link = await press(".menu__nav a", 2);
    await wait(2600);
    const after = await facts(state);
    await shot("mobile-menu-after");
    return { how, open, link, after };
  },

  async notFound() {
    // Leave the water first: under software GL the busy scene can hold the next navigation past the default timeout.
    await page.goto("about:blank").catch(() => undefined);
    await page.goto(new URL("/a-page-that-is-not-there", url).href, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await page.waitForSelector("h1", { timeout: 60_000 }).catch(() => undefined);
    await wait(2500);
    const seen = await facts(`({ title: document.title, h1: document.querySelector("h1")?.textContent, links: [...document.querySelectorAll("main a, main button")].map((a) => a.textContent.trim()).slice(0, 4) })`);
    await shot("not-found");
    return seen;
  },
};

try {
  await ready();
  const everyday = mobile ? ["mobileMenu", "booking", "doors", "form", "notFound"] : ["keyboard", "nav", "booking", "doors", "menu", "form", "notFound"];
  // Steps outside the everyday walk run only when asked for by name.
  const order = only.length > 0 ? only.filter((name) => name in steps) : everyday;
  for (const name of order) {
    try {
      report.steps.push({ step: name, ...(await steps[name]()) });
    } catch (error) {
      report.steps.push({ step: name, error: String(error).split("\n")[0].slice(0, 240) });
    }
    process.stderr.write(`step ${name}\n`);
  }
} finally {
  await browser.close().catch(() => {});
}

console.log(JSON.stringify(report, null, 1));
