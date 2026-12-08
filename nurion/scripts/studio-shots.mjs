// Screenshots of the studio at /admin for design review, with a stand-in for the content service.
//
//   node scripts/studio-shots.mjs <url> [--size desktop|tablet|mobile] [--only overview,hero] [--open Images] [--out dir]
//
// --open names a folded group of fields ("Images"): each page that has one gets a further screenshot
// with that group unfolded, which is where the pictures an editor can replace are shown.
//
// Every request to the content service (sign-in, documents, media) is answered here with an empty
// workspace. Nothing reaches the real project and no account is needed: the studio shows what a new
// editor sees, which is the site's bundled copy and pictures with no drafts and nothing published.
// This looks at the studio; it does not test it. The tests are in e2e/cms.spec.ts.
// Prints JSON: the screenshots written, whether a page is wider than its window, each sidebar link (the
// width of its icon, whether its label is cut short, the room left beside it), and console errors.
import { mkdir } from "node:fs/promises";
import path from "node:path";

const args = process.argv.slice(2);
const url = args.shift();
if (!url || !URL.canParse(url)) throw new Error("Usage: node scripts/studio-shots.mjs <url> [--size desktop|tablet|mobile] [--only a,b] [--open Images] [--out dir]");

const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};
// One window for each of the studio's three layouts: a side column, a narrower side column, a bar across the top.
const SIZES = {
  desktop: { width: 1280, height: 800 },
  tablet: { width: 820, height: 1180 },
  mobile: { width: 390, height: 844 },
};
const size = option("size", "desktop");
const viewport = SIZES[size];
if (!viewport) throw new Error(`--size is one of: ${Object.keys(SIZES).join(", ")}`);
const mobile = size === "mobile";
const only = (option("only", "") || "").split(",").filter(Boolean);
const open = option("open", "") || "";
const out = option("out", path.join("..", ".rork", "web-verification", `studio-${size}`));

/** Screenshot name and the path under /admin it is taken at. */
const PAGES = [
  ["overview", ""],
  ["pages", "pages"],
  ["hero", "edit/hero"],
  ["people", "edit/people"],
  ["menu", "edit/menu"],
  ["media", "media"],
  ["settings", "settings"],
].filter(([name]) => only.length === 0 || only.includes(name));

const site = new URL(url).origin;
const editor = "00000000-0000-4000-8000-000000000000";
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
// Shaped like a session token so the client accepts it. It is signed by nobody and opens nothing.
const token = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: editor, role: "authenticated", exp: 2_000_000_000 })}.c2ln`;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
};

const { chromium } = await import(process.env.RORK_PLAYWRIGHT_MODULE ?? "/usr/local/lib/node_modules/playwright/index.mjs");
await mkdir(out, { recursive: true });

const browser = await chromium.launch();
const report = { size, viewport, shots: [], sidebar: null, unanswered: [], console: [], pageErrors: [] };

try {
  const context = await browser.newContext({
    viewport,
    isMobile: mobile,
    hasTouch: size !== "desktop",
    deviceScaleFactor: mobile ? 2 : 1,
  });
  await context.route(
    (address) => address.origin !== site && /^\/(auth|rest|storage)\/v1\//.test(address.pathname),
    async (route) => {
      const request = route.request();
      const { pathname } = new URL(request.url());
      const reply = (json, status = 200) => route.fulfill({ status, contentType: "application/json", headers: cors, json });
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      if (pathname === "/auth/v1/token") {
        return reply({
          access_token: token,
          token_type: "bearer",
          expires_in: 3600,
          expires_at: 2_000_000_000,
          refresh_token: "stand-in",
          user: { id: editor, email: "editor@example.com", app_metadata: {}, user_metadata: {}, aud: "authenticated", created_at: "2026-01-01T00:00:00.000Z" },
        });
      }
      if (pathname === "/auth/v1/logout") return route.fulfill({ status: 204, headers: cors });
      if (pathname.endsWith("/cms_is_admin")) return reply(true);
      if (pathname.endsWith("/object/sign/cms-media")) return reply([]);
      if (/\/(cms_documents|cms_published|cms_activity|cms_media)$/.test(pathname)) return reply([]);
      report.unanswered.push(`${request.method()} ${pathname}`);
      return reply({ message: `No stand-in for ${pathname}` }, 404);
    },
  );

  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") report.console.push(message.text().slice(0, 400));
  });
  page.on("pageerror", (error) => report.pageErrors.push(String(error).slice(0, 400)));

  /** Waits for the type and the pictures: a screenshot taken before them shows the wrong page. */
  const settled = async () => {
    await page
      .waitForFunction(
        () => document.fonts.status === "loaded" && [...document.images].every((image) => image.complete),
        null,
        { timeout: 20_000 },
      )
      .catch(() => undefined);
    await page.waitForTimeout(500);
  };
  const shot = async (name) => {
    const file = path.join(out, `${name}.png`);
    await page.screenshot({ path: file });
    const width = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    report.shots.push({ name, file, at: new URL(page.url()).pathname, wider: width[0] > width[1] ? width : false });
  };

  /** Each sidebar link as it is laid out: an icon narrower than it was drawn, or a label cut short, is a fault. */
  const sidebar = () =>
    page.evaluate(() =>
      [...document.querySelectorAll(".studio-sidebar nav a")].map((link) => {
        const icon = link.querySelector("svg");
        const label = link.querySelector("span");
        const edge = link.getBoundingClientRect().right - parseFloat(getComputedStyle(link).paddingRight);
        return {
          label: label?.textContent ?? "",
          icon: icon ? Math.round(icon.getBoundingClientRect().width * 10) / 10 : null,
          cut: label ? label.scrollWidth > label.clientWidth : null,
          spare: label ? Math.round((edge - label.getBoundingClientRect().right) * 10) / 10 : null,
        };
      }),
    );

  await page.goto(new URL("/admin", url).href, { waitUntil: "domcontentloaded" });
  await page.getByLabel("Email address").waitFor({ timeout: 40_000 });
  await settled();
  await shot("sign-in");

  await page.getByLabel("Email address").fill("editor@example.com");
  await page.getByLabel("Password", { exact: true }).fill("a-stand-in-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.locator(".studio-shell").waitFor({ timeout: 20_000 });

  for (const [name, route] of PAGES) {
    await page.goto(new URL(`/admin/${route}`, url).href, { waitUntil: "domcontentloaded" });
    await page.locator(".studio-content > :not(.studio-empty)").first().waitFor({ timeout: 30_000 }).catch(() => undefined);
    await settled();
    report.sidebar ??= await sidebar();
    await shot(name);
    // A long page gets a second look further down, where its fields and the publishing bar are.
    const further = await page.evaluate(() => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (room < window.innerHeight * 0.4) return false;
      window.scrollTo(0, Math.min(room, window.innerHeight * 0.9));
      return true;
    });
    if (further) {
      await settled();
      await shot(`${name}-2`);
    }
    const group = open ? page.locator(".studio-disclosure > summary").filter({ hasText: new RegExp(`^${open}$`) }).first() : null;
    if (group && (await group.count())) {
      await group.click();
      await group.evaluate((summary) => window.scrollTo(0, summary.getBoundingClientRect().top + window.scrollY - 90));
      await settled();
      await shot(`${name}-open`);
    }
    process.stderr.write(`studio ${name}\n`);
  }
} finally {
  await browser.close().catch(() => {});
}

console.log(JSON.stringify(report, null, 1));
