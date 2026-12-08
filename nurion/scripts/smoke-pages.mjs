/**
 * Smoke test for the public pages. Starts at the main pages, follows every internal link it finds, and
 * reports pages that fail to render, log errors, lead nowhere, point at a missing anchor, or overflow sideways.
 *
 *   node scripts/smoke-pages.mjs <base-url> [--mode mobile|desktop] [--shots <folder>]
 *
 * With --shots, the top of each main page is saved as a JPEG in that folder.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";

const args = process.argv.slice(2);
const base = args.shift();
if (!base || !URL.canParse(base)) throw new Error("Usage: node scripts/smoke-pages.mjs <base-url> [--mode mobile|desktop] [--shots <folder>]");

const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};
const mode = option("mode", "mobile");
const shots = option("shots", "");
const mobile = mode === "mobile";
const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const origin = new URL(base).origin;
const START = ["/", "/book", "/services", "/our-philosophy", "/team", "/lounge", "/journal", "/contact"];

const { chromium } = await import(process.env.RORK_PLAYWRIGHT_MODULE ?? "/usr/local/lib/node_modules/playwright/index.mjs");
if (shots) await mkdir(shots, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"],
});
const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

const queue = [...START];
/** Every address found, and the page that first linked to it. */
const seen = new Map(START.map((address) => [address, "start"]));
/** The ids each visited page has, and the anchors other pages expect of it. */
const ids = new Map();
const wanted = [];
const problems = [];
const messages = new Map();

const note = (message, address) => {
  const key = message.replace(/\s+/g, " ").slice(0, 220);
  const entry = messages.get(key) ?? { count: 0, first: address };
  entry.count += 1;
  messages.set(key, entry);
};

async function visit(address) {
  const page = await context.newPage();
  page.on("pageerror", (error) => note(`pageerror: ${error.message}`, address));
  page.on("console", (message) => {
    if (message.type() === "error") note(`console: ${message.text()} ${message.location().url.split("?")[0]}`, address);
  });
  try {
    await page.goto(origin + address, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForSelector("main#main, .pg-book, [class*='lost']", { timeout: 20_000 });
    await page.waitForTimeout(500);
    const facts = await page.evaluate(() => ({
      lost: !!document.querySelector("[class*='lost']"),
      // A step that is not shown keeps its heading in the document; only the ones on screen count.
      headings: Array.from(document.querySelectorAll("h1")).filter((heading) => heading.getClientRects().length > 0).length,
      title: document.title.trim(),
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      ids: Array.from(document.querySelectorAll("[id]"), (element) => element.id),
      links: Array.from(document.querySelectorAll("a[href]"), (link) => link.getAttribute("href")),
      unnamed: Array.from(document.querySelectorAll("main a[href], main button"))
        .filter((element) => !element.textContent.trim() && !element.getAttribute("aria-label")).length,
    }));
    ids.set(address, new Set(facts.ids));
    if (facts.lost) problems.push(`${address}: shows "page not found" (linked from ${seen.get(address)})`);
    if (facts.headings !== 1) problems.push(`${address}: ${facts.headings} h1 headings`);
    if (!facts.title) problems.push(`${address}: no document title`);
    if (facts.overflow > 1) problems.push(`${address}: ${facts.overflow}px wider than the screen`);
    if (facts.unnamed) problems.push(`${address}: ${facts.unnamed} links or buttons without a name`);
    for (const href of facts.links) {
      if (!href || /^(mailto:|tel:)/i.test(href)) continue;
      const url = new URL(href, origin + address);
      if (url.origin !== origin || url.pathname.startsWith("/admin") || /\.[a-z0-9]{2,5}$/i.test(url.pathname)) continue;
      const target = url.pathname + url.search;
      if (url.hash.length > 1) wanted.push({ target, id: decodeURIComponent(url.hash.slice(1)), from: address });
      if (!seen.has(target)) { seen.set(target, address); queue.push(target); }
    }
    if (shots && START.includes(address)) {
      const name = `${mode}-${address === "/" ? "home" : address.slice(1).replace(/\W+/g, "-")}.jpg`;
      await page.screenshot({ path: path.join(shots, name), type: "jpeg", quality: 70 });
    }
  } catch (error) {
    problems.push(`${address}: did not render (${String(error.message).split("\n")[0]})`);
  } finally {
    await page.close();
  }
}

while (queue.length) await Promise.all(queue.splice(0, 4).map(visit));
await browser.close();

const missing = new Set();
for (const { target, id, from } of wanted) {
  const known = ids.get(target);
  if (known && !known.has(id)) missing.add(`${target}#${id}: no such anchor (linked from ${from})`);
}

console.log(JSON.stringify({
  mode,
  visited: seen.size,
  problems: [...problems, ...missing],
  messages: Array.from(messages, ([message, { count, first }]) => `${count}x ${message} (first on ${first})`),
}, null, 1));
