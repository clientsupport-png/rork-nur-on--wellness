// How much of the page a change of state restyles, in headless Chromium.
//
//   node scripts/restyle.mjs <url> [--size laptop|mobile|WxH] [--at selector] [--only name,name]
//                                  [--without "text|text"] [--without-rules from-to,from-to] [--try "property=value"]
//                                  [--prepare "script"]
//
// Each state the page keeps on <html> is switched on, held for a few frames and switched off again, while the
// browser is traced. For each one this prints how many elements had their styles worked out again, and how long
// style and layout took. A state that touches the whole document shows up here as a count near the page's own
// element count, whatever the selectors look like: an inherited property changing on the root does that.
//
// --without  Drops every style rule whose selector contains one of the texts before measuring, to find the
//            rule that makes a change expensive. --without-rules drops them by position instead (the report
//            says how many there are), which is how to search when nothing points at a selector.
// --try      Adds one more case: "property=value" is an inline style on <html>, "class:name" a class on it.
//            Either can be aimed at another element: "selector|property=value". May be given more than once.
// --prepare  Runs a script in the page before measuring, for anything the options above cannot say.
const args = process.argv.slice(2);
const url = args.shift();
if (!url || !URL.canParse(url)) throw new Error("Usage: node scripts/restyle.mjs <url> [options]");

const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};

const SIZES = { laptop: { width: 1280, height: 720 }, mobile: { width: 390, height: 844 }, tablet: { width: 820, height: 1180 } };
const sizeName = option("size", "laptop");
const viewport = SIZES[sizeName] ?? (() => {
  const [width, height] = sizeName.split("x").map(Number);
  return { width, height };
})();
const touch = viewport.width < 900;
const at = option("at", "");
const only = option("only", "").split(",").filter(Boolean);
const without = option("without", "").split("|").filter(Boolean);
const withoutRules = option("without-rules", "")
  .split(",")
  .filter(Boolean)
  .map((range) => range.split("-").map(Number));
const extras = args.flatMap((arg, index) => (arg === "--try" && args[index + 1] ? [args[index + 1]] : []));
const prepare = option("prepare", "");

const CASES = [
  ["nothing", ""],
  ["class is-night", "class:is-night"],
  ["class is-menu-open", "class:is-menu-open"],
  ["class is-room-open", "class:is-room-open"],
  ["class is-booking-open", "class:is-booking-open"],
  ["class is-yellow", "class:is-yellow"],
  ["class is-locked", "class:is-locked"],
  ["class has-cursor", "class:has-cursor"],
  ["class no-webgl", "class:no-webgl"],
  ["class lenis-scrolling", "class:lenis-scrolling"],
  ["class lenis-stopped", "class:lenis-stopped"],
  ["data-mist", "attr:data-mist=true"],
  ["data-phase", "attr:data-phase=elsewhere"],
  ["style background", "style:background=rgb(59, 36, 20)"],
  ["style scrollbar-color", "style:scrollbar-color=red transparent"],
  ["style color (inherited)", "style:color=rgb(1, 2, 3)"],
  // What the dialog library does to the page while a dialog is open.
  ["dialog: body pointer-events", "body|style:pointer-events=none"],
  ["dialog: #root aria-hidden", "#root|attr:aria-hidden=true"],
].filter(([name]) => only.length === 0 || only.some((wanted) => name.includes(wanted)));
for (const extra of extras) {
  const [target, what] = extra.includes("|") ? extra.split(/\|(.*)/s) : ["", extra];
  const spec = what.startsWith("class:") || what.startsWith("attr:") ? what : `style:${what}`;
  CASES.push([`try ${extra}`, target ? `${target}|${spec}` : spec]);
}

const { chromium } = await import(process.env.RORK_PLAYWRIGHT_MODULE ?? "/usr/local/lib/node_modules/playwright/index.mjs");
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"],
});

try {
  const context = await browser.newContext({ viewport, isMobile: touch, hasTouch: touch, deviceScaleFactor: touch ? 2 : 1 });
  await context.addInitScript(() => {
    const proto = window.WebGL2RenderingContext?.prototype;
    if (!proto) return;
    for (const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements", "generateMipmap"]) {
      proto[name] = function stub() {};
    }
  });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.dataset.phase === "ready", null, { timeout: 90_000 });
  await page.waitForTimeout(2500);
  if (at) {
    await page.evaluate((selector) => {
      const element = document.querySelector(selector);
      if (element) window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY);
    }, at);
    await page.waitForTimeout(2500);
  }

  const dropped = await page.evaluate(
    ({ texts, ranges }) => {
      // Every style rule in the page, in order, with the list that owns it.
      const all = [];
      const walk = (owner) => {
        let rules;
        try {
          rules = owner.cssRules;
        } catch {
          return;
        }
        for (let index = 0; index < rules.length; index += 1) {
          const rule = rules[index];
          if (typeof rule.selectorText === "string") all.push({ owner, rule });
          else if (rule.cssRules) walk(rule);
        }
      };
      for (const sheet of document.styleSheets) walk(sheet);
      const doomed = all.filter(({ rule }, position) => {
        if (texts.some((text) => rule.selectorText.includes(text))) return true;
        return ranges.some(([from, to]) => position >= from && position < to);
      });
      const names = doomed.map(({ rule }) => rule.selectorText);
      for (const { owner, rule } of doomed.reverse()) {
        const index = [...owner.cssRules].indexOf(rule);
        if (index !== -1) owner.deleteRule(index);
      }
      return { rules: all.length, dropped: names.length, first: names.slice(0, 6) };
    },
    { texts: without, ranges: withoutRules },
  );
  if (prepare) dropped.prepared = await page.evaluate(prepare);
  if (dropped.dropped > 0 || prepare) await page.waitForTimeout(600);

  await browser.startTracing(page, { categories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "blink.user_timing"] });
  const elements = await page.evaluate(async (cases) => {
    const frames = (count) =>
      new Promise((resolve) => {
        const step = () => (count-- > 0 ? requestAnimationFrame(step) : resolve());
        requestAnimationFrame(step);
      });
    const change = (spec, on) => {
      if (spec === "") return;
      // "selector|kind:rest" aims the change at another element than the root.
      const aimed = /^[^:]*\|/.test(spec);
      const what = aimed ? spec.slice(spec.indexOf("|") + 1) : spec;
      const root = aimed ? document.querySelector(spec.slice(0, spec.indexOf("|"))) : document.documentElement;
      if (!root) return;
      const [kind, rest] = what.split(/:(.*)/s);
      if (kind === "class") {
        // Switched away from whatever it is now, and back.
        root.classList.toggle(rest);
        void on;
      } else if (kind === "attr") {
        const [name, value] = rest.split("=");
        if (on) {
          root.dataset.restyleWas = root.getAttribute(name) ?? "\u0000";
          root.setAttribute(name, value);
        } else {
          const was = root.dataset.restyleWas;
          delete root.dataset.restyleWas;
          if (was === "\u0000" || was === undefined) root.removeAttribute(name);
          else root.setAttribute(name, was);
        }
      } else if (kind === "style") {
        const [name, value] = rest.split("=");
        if (on) root.style.setProperty(name, value);
        else root.style.removeProperty(name);
      }
    };
    for (let index = 0; index < cases.length; index += 1) {
      await frames(3);
      performance.mark(`restyle:${index}:on`);
      change(cases[index][1], true);
      await frames(3);
      performance.mark(`restyle:${index}:off`);
      change(cases[index][1], false);
    }
    await frames(3);
    performance.mark("restyle:end");
    return document.querySelectorAll("*").length;
  }, CASES);
  const trace = JSON.parse((await browser.stopTracing()).toString());
  const events = (trace.traceEvents ?? trace).slice().sort((a, b) => a.ts - b.ts);

  const marks = events.filter((event) => typeof event.name === "string" && event.name.startsWith("restyle:"));
  const rows = [];
  for (let index = 0; index < marks.length - 1; index += 1) {
    const [, which, side] = marks[index].name.split(":");
    const from = marks[index].ts;
    const until = marks[index + 1].ts;
    let count = 0;
    let most = 0;
    let style = 0;
    let layout = 0;
    for (const event of events) {
      if (event.ph !== "X" || event.ts < from || event.ts >= until) continue;
      if (event.name === "UpdateLayoutTree") {
        count += event.args?.elementCount ?? 0;
        most = Math.max(most, event.args?.elementCount ?? 0);
        style += event.dur;
      }
      if (event.name === "Layout") layout += event.dur;
    }
    rows.push({ state: CASES[Number(which)][0], side, restyled: count, inOneGo: most, styleMs: +(style / 1000).toFixed(2), layoutMs: +(layout / 1000).toFixed(2) });
  }
  console.log(JSON.stringify({ size: sizeName, at: at || "top", elements, styleRules: dropped, rows }, null, 1));
} finally {
  await browser.close();
}
