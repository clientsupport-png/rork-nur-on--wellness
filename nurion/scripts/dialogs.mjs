// Checks the site's three dialogs (consultation drawer, phone menu, a door's room) in headless Chromium.
//
//   node scripts/dialogs.mjs <url> [--mode desktop|mobile] [--reduced] [--only a,b]
//
// Unlike interact.mjs this one asserts. Each line of the report is one expectation and whether it held;
// the process exits with 1 if any did not. The water's draw calls are stubbed, so frames come at the
// display's pace and the timings here are the page's own.
const args = process.argv.slice(2);
const url = args.shift();
if (!url || !URL.canParse(url)) throw new Error("Usage: node scripts/dialogs.mjs <url> [--mode desktop|mobile] [--reduced]");

const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};
const mobile = option("mode", "desktop") === "mobile";
const reduced = args.includes("--reduced");
const only = (option("only", "") || "").split(",").filter(Boolean);
const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 };

const { chromium } = await import(process.env.RORK_PLAYWRIGHT_MODULE ?? "/usr/local/lib/node_modules/playwright/index.mjs");
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"],
});

const results = [];
const problems = [];
let failed = 0;
const expect = (name, held, seen) => {
  if (!held) failed += 1;
  results.push(`${held ? "ok  " : "FAIL"} ${name}${held ? "" : `  <- ${JSON.stringify(seen)}`}`);
};

try {
  const context = await browser.newContext({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  await context.addInitScript(() => {
    const proto = window.WebGL2RenderingContext?.prototype;
    if (!proto) return;
    for (const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements", "generateMipmap"]) {
      proto[name] = function stub() {};
    }
  });
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text().slice(0, 300)}`);
  });
  page.on("pageerror", (error) => problems.push(`page: ${String(error).slice(0, 300)}`));

  const wait = (ms) => page.waitForTimeout(ms);
  const see = (expression) => page.evaluate(expression);
  const press = (selector, nth = 0) => {
    const target = page.locator(selector).nth(nth);
    return mobile ? target.tap({ timeout: 10_000 }) : target.click({ timeout: 10_000 });
  };
  const load = async () => {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.documentElement.dataset.phase === "ready", null, { timeout: 40_000 });
    await wait(1200);
  };

  /** What the page says about its dialogs right now. */
  const facts = () =>
    see(`(() => {
      const one = (selector) => document.querySelector(selector);
      const drawer = one(".drawer"), scrim = one(".scrim"), menu = one(".menu"), room = one(".room");
      const x = (element) => (element ? Math.round(new DOMMatrixReadOnly(getComputedStyle(element).transform).m41) : null);
      const active = document.activeElement;
      return {
        html: document.documentElement.className,
        drawer: drawer ? { in: drawer.dataset.in ?? null, x: x(drawer), opacity: Number(getComputedStyle(drawer).opacity), right: Math.round(drawer.getBoundingClientRect().right) } : null,
        scrim: scrim ? { in: scrim.dataset.in ?? null, opacity: Number(getComputedStyle(scrim).opacity) } : null,
        menu: menu ? { in: menu.dataset.in ?? null, clip: getComputedStyle(menu).clipPath, opacity: Number(getComputedStyle(menu).opacity) } : null,
        room: room ? { shown: room.dataset.shown ?? null } : null,
        doors: one(".doors")?.dataset.state ?? null,
        focus: active ? { tag: active.tagName, label: (active.getAttribute("aria-label") || active.textContent || "").trim().slice(0, 40), inDrawer: !!drawer?.contains(active), inMenu: !!menu?.contains(active), inRoom: !!room?.contains(active), id: active.id } : null,
        bodyPointer: document.body.style.pointerEvents,
        rootHidden: one("#root")?.getAttribute("aria-hidden"),
        y: Math.round(window.scrollY),
        // Where a scrollbar takes up room, the page ends short of the window.
        width: document.body.clientWidth,
      };
    })()`);
  /** The element a tap at this point would reach. */
  const under = (x, y) =>
    see(`(() => { const e = document.elementFromPoint(${x}, ${y}); return e ? (e.id ? "#" + e.id : e.className && typeof e.className === "string" ? "." + e.className.split(" ")[0] : e.tagName) : null; })()`);

  const checks = {
    async cursor() {
      if (mobile) return;
      const seen = await see(`({ html: document.documentElement.classList.contains("has-cursor"), body: getComputedStyle(document.body).cursor, link: getComputedStyle(document.querySelector("a")).cursor })`);
      if (reduced) expect("reduced motion keeps the system cursor", seen.html === false && seen.body !== "none", seen);
      else expect("the system cursor is hidden from the first frame", seen.html === true && seen.body === "none" && seen.link === "none", seen);
    },

    async drawer() {
      const opener = mobile ? ".hero .btn" : ".nav__book";
      const count = await page.locator(opener).count();
      // On a phone the hero has two buttons; the one that books is the first that is not a link.
      let index = 0;
      if (mobile) {
        const labels = await page.locator(opener).allTextContents();
        index = Math.max(0, labels.findIndex((label) => /consult|book|request/i.test(label)));
      }
      expect("the page has a way to open the drawer", count > 0, { opener, count });
      const before = await facts();
      expect("no drawer in the page before it is asked for", before.drawer === null && before.scrim === null, before);

      await press(opener, index);
      await wait(60);
      const opening = await facts();
      expect("drawer: on the page and marked in, at once", opening.drawer?.in === "true" && opening.scrim?.in === "true", opening);
      expect("drawer: html carries is-booking-open and the page is locked", /is-booking-open/.test(opening.html) && /is-locked/.test(opening.html), opening.html);
      expect("drawer: focus has moved inside", opening.focus?.inDrawer === true, opening.focus);
      const running = await see(`document.querySelector(".drawer").getAnimations().map((a) => a.transitionProperty + ":" + a.playState)`);
      expect("drawer: its entrance is a CSS transition", running.length > 0 && running.every((entry) => /^(transform|opacity):/.test(entry)), running);
      if (!reduced) expect("drawer: still on its way in after 60ms", (opening.drawer?.x ?? 0) > 0, opening.drawer);
      else expect("drawer: reduced motion does not slide", opening.drawer?.x === 0, opening.drawer);

      await wait(900);
      const open = await facts();
      expect("drawer: arrives fully", open.drawer?.x === 0 && open.drawer?.opacity === 1 && open.drawer?.right === open.width, open.drawer);
      expect("drawer: scrim fully in", open.scrim?.opacity === 1, open.scrim);
      const beneath = await under(40, 300);
      expect("drawer: the page beneath cannot be reached", mobile ? beneath === ".drawer" || beneath === ".drawer__body" || beneath !== null : beneath === ".scrim", beneath);
      expect("drawer: the page is hidden from assistive technology", open.rootHidden === "true", open.rootHidden);

      // Scroll lock: a wheel over the scrim must not move the page.
      if (!mobile) {
        await page.mouse.move(60, 400);
        await page.mouse.wheel(0, 600);
        await wait(400);
        const after = await facts();
        expect("drawer: the page does not scroll beneath it", after.y === open.y, { before: open.y, after: after.y });
      }

      // Focus trap: twenty tabs never leave the drawer.
      let escaped = 0;
      for (let i = 0; i < 20; i += 1) {
        await page.keyboard.press("Tab");
        const inside = await see(`!!document.querySelector(".drawer")?.contains(document.activeElement)`);
        if (!inside) escaped += 1;
      }
      expect("drawer: Tab stays inside", escaped === 0, { escaped });

      await page.keyboard.press("Escape");
      await wait(60);
      const leaving = await facts();
      expect("drawer: Escape starts it leaving, still on the page", leaving.drawer !== null && leaving.drawer.in === null && !/is-booking-open/.test(leaving.html), leaving);
      await wait(reduced ? 500 : 800);
      const gone = await facts();
      expect("drawer: gone from the page once it has left", gone.drawer === null && gone.scrim === null, gone);
      expect("drawer: page unlocked, body and root restored", !/is-locked/.test(gone.html) && gone.bodyPointer === "" && gone.rootHidden === null, gone);
      if (!mobile) expect("drawer: focus returns to the button that opened it", gone.focus?.label?.length > 0 && gone.focus.tag === "BUTTON", gone.focus);

      // The scrim closes it.
      if (!mobile) {
        await press(opener, index);
        await wait(900);
        await page.mouse.click(60, 400);
        await wait(900);
        const closed = await facts();
        expect("drawer: a click on the scrim closes it", closed.drawer === null, closed.drawer);
      }

      // Closed while still opening: it must turn round from where it is, not jump.
      if (!reduced) {
        await press(opener, index);
        await wait(140);
        const mid = (await facts()).drawer;
        await page.keyboard.press("Escape");
        await wait(40);
        const turned = (await facts()).drawer;
        await wait(120);
        const later = (await facts()).drawer;
        expect("drawer: closed mid-way, it turns round where it stands", mid !== null && turned !== null && turned.x >= mid.x - 80 && turned.x < (mobile ? 390 : 528) && (later === null || later.x >= turned.x), { mid, turned, later });
        await wait(900);
        expect("drawer: and is let go afterwards", (await facts()).drawer === null, null);
      }

      // What was typed is kept between visits.
      await press(opener, index);
      await wait(900);
      await page.locator(".drawer input[autocomplete='name']").fill("Asha Verma");
      await page.keyboard.press("Escape");
      await wait(900);
      await press(opener, index);
      await wait(900);
      const kept = await page.locator(".drawer input[autocomplete='name']").inputValue();
      expect("drawer: what was typed is still there on return", kept === "Asha Verma", kept);
      await page.locator(".drawer input[autocomplete='name']").fill("");
      await press(".drawer .close");
      await wait(900);
      expect("drawer: its close button closes it", (await facts()).drawer === null, null);
    },

    async menu() {
      if (!mobile) return;
      await see(`window.scrollTo(0, 0)`);
      await wait(500);
      await press(".nav__toggle");
      await wait(60);
      const opening = await facts();
      expect("menu: on the page and marked in, at once", opening.menu?.in === "true", opening.menu);
      expect("menu: html carries is-menu-open and the page is locked", /is-menu-open/.test(opening.html) && /is-locked/.test(opening.html), opening.html);
      await wait(1500);
      const open = await facts();
      const radius = /circle\(([\d.]+)px/.exec(open.menu?.clip ?? "");
      if (reduced) expect("menu: reduced motion shows it whole, without the circle", open.menu?.opacity === 1 && !/circle\(0/.test(open.menu?.clip ?? ""), open.menu);
      else expect("menu: the circle has opened over the whole screen", radius !== null && Number(radius[1]) > 844, open.menu);
      const words = await see(`[...document.querySelectorAll(".menu__word")].map((w) => Math.round(new DOMMatrixReadOnly(getComputedStyle(w).transform).m42))`);
      expect("menu: every word has risen into place", words.length > 3 && words.every((y) => y === 0), words);
      expect("menu: focus is on its close button", open.focus?.inMenu === true && /close/i.test(open.focus.label), open.focus);
      const beneath = await under(195, 500);
      expect("menu: the page beneath cannot be reached", beneath !== null && (await see(`!!document.querySelector(".menu").contains(document.elementFromPoint(195, 500))`)), beneath);

      await press(".menu .close");
      await wait(60);
      const leaving = await facts();
      expect("menu: closing starts it leaving, still on the page", leaving.menu !== null && leaving.menu.in === null, leaving.menu);
      await wait(1000);
      const gone = await facts();
      expect("menu: gone from the page once it has left", gone.menu === null && !/is-locked|is-menu-open/.test(gone.html) && gone.bodyPointer === "" && gone.rootHidden === null, gone);
      expect("menu: focus returns to the menu button", /menu/i.test(gone.focus?.label ?? ""), gone.focus);

      // A link closes the menu and then takes the reader there.
      await press(".nav__toggle");
      await wait(1300);
      const href = await page.locator(".menu__nav a").nth(2).getAttribute("href");
      await press(".menu__nav a", 2);
      await wait(3200);
      const after = await facts();
      const targetTop = await see(`Math.round(document.querySelector(${JSON.stringify(href)}).getBoundingClientRect().top)`);
      expect("menu: a link closes it and the page arrives at the section", after.menu === null && Math.abs(targetTop) < 120 && after.y > 500, { href, targetTop, y: after.y });
      expect("menu: focus follows to that section", after.focus?.id === href.slice(1), after.focus);

      // Its booking button hands over to the drawer.
      await see(`window.scrollTo(0, 0)`);
      await wait(900);
      await press(".nav__toggle");
      await wait(1300);
      await press(".menu__foot button");
      await wait(1600);
      const handed = await facts();
      expect("menu: its booking button swaps the menu for the drawer", handed.menu === null && handed.drawer?.x === 0 && handed.focus?.inDrawer === true, handed);
      expect("menu: the page stays locked through the swap", /is-locked/.test(handed.html), handed.html);
      await page.keyboard.press("Escape");
      await wait(1000);
      const end = await facts();
      expect("menu: after the drawer, everything is released", end.drawer === null && !/is-locked/.test(end.html) && end.bodyPointer === "" && end.rootHidden === null, end);
    },

    async room() {
      await see(`(() => { const d = document.querySelector("[data-scene='doors'] .doors__row"); window.scrollTo(0, d.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.2); })()`);
      await wait(1500);
      await press(".door", mobile ? 0 : 1);
      await page.waitForFunction(() => document.querySelector(".doors")?.dataset.state === "open", null, { timeout: 20_000 });
      await wait(1900);
      const open = await facts();
      expect("room: open, shown, focus inside", open.room?.shown === "true" && open.focus?.inRoom === true && /is-room-open/.test(open.html), open);
      const words = await see(`[...document.querySelectorAll(".room__body > *")].map((e) => [Number(getComputedStyle(e).opacity), new DOMMatrixReadOnly(getComputedStyle(e).transform).m42])`);
      expect("room: its words have arrived", words.length > 2 && words.every(([opacity, y]) => opacity === 1 && Math.abs(y) < 0.5), words);

      // The drawer opens over the room and leaves the room as it was.
      await press(".room__actions .btn", 0);
      await wait(1200);
      const both = await facts();
      expect("room: the drawer opens over it", both.drawer?.x === 0 && both.room !== null && both.focus?.inDrawer === true, both);
      const top = await under(viewport.width - 60, 300);
      expect("room: the drawer is what a tap reaches", await see(`!!document.querySelector(".drawer").contains(document.elementFromPoint(${viewport.width - 60}, 300))`), top);
      await page.keyboard.press("Escape");
      await wait(1000);
      const back = await facts();
      expect("room: Escape closes the drawer only", back.drawer === null && back.room?.shown === "true" && back.doors === "open", back);
      expect("room: focus comes back into the room", back.focus?.inRoom === true, back.focus);
      expect("room: the page is still locked for the room", /is-locked/.test(back.html) && /is-room-open/.test(back.html), back.html);

      await page.keyboard.press("Escape");
      await page.waitForFunction(() => document.querySelector(".doors")?.dataset.state === "closed", null, { timeout: 20_000 });
      await wait(900);
      const closed = await facts();
      expect("room: Escape then closes the room and releases the page", closed.room === null && !/is-locked|is-room-open/.test(closed.html) && closed.bodyPointer === "" && closed.rootHidden === null, closed);
      expect("room: focus returns to its door", closed.focus?.tag === "BUTTON", closed.focus);
      const fixed = await see(`document.querySelectorAll(".door__window[data-fixed='true']").length`);
      expect("room: the window is back in its wall", fixed === 0, fixed);
    },
  };

  await load();
  for (const [name, check] of Object.entries(checks)) {
    if (only.length > 0 && !only.includes(name)) continue;
    try {
      await check();
    } catch (error) {
      expect(`${name}: ran to the end`, false, String(error).split("\n")[0].slice(0, 200));
    }
  }
} finally {
  await browser.close().catch(() => {});
}

for (const line of results) console.log(line);
for (const line of problems) console.log(`note ${line}`);
console.log(`${results.length - failed}/${results.length} held (${mobile ? "mobile" : "desktop"}${reduced ? ", reduced motion" : ""})`);
process.exit(failed > 0 ? 1 : 0);
