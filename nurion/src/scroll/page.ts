import { gsap } from "@/lib/gsap";

/**
 * The page's clock and its ruler.
 *
 * Everything that follows the scroll position hangs from here, so a frame is one pass in a fixed order:
 * the page is moved, its position is read once, and then every follower writes. Nothing reads the layout
 * after something has written to it, which is what makes a browser lay the page out twice in one frame.
 *
 * Geometry is measured only when the page changes shape (a resize, fonts arriving, a section growing),
 * and kept in document coordinates, so following the scroll costs arithmetic and nothing else.
 */

/** Runs first in a frame and may move the page: the smooth scroll, a glide to an anchor. */
export type Driver = (time: number, delta: number) => void;

export interface Follower {
  /** The page has changed shape. Read the layout here, in document coordinates. Write nothing. */
  measure?: () => void;
  /** The page has moved, or changed shape. Write here. Read nothing from the layout. */
  frame?: (y: number) => void;
}

interface Entry {
  follower: Follower;
  /** Not measured or framed yet. */
  fresh: boolean;
  gone: boolean;
}

/** A page that has stood still this long is measured again when it next moves, in case it changed unseen. */
const REST = 1.2;

let drivers: Driver[] = [];
let entries: Entry[] = [];
let lates: (() => void)[] = [];
let running = false;
/** The geometry is out of date. */
let stale = true;
/** Every follower is owed a frame, whether or not the page has moved. */
let owed = true;
/** The document's full height, as last measured. */
let extent = 0;
let now = 0;
let movedAt = -REST;
let observer: ResizeObserver | null = null;
let watched = new WeakSet<Element>();

function invalidate(): void {
  stale = true;
}

/** Sections come and go with the route. Each one is watched, so a section that grows is noticed. */
function watch(): void {
  if (observer === null) return;
  const sections = document.querySelectorAll("main > *, .footer");
  for (let i = 0; i < sections.length; i += 1) {
    const section = sections[i];
    if (watched.has(section)) continue;
    watched.add(section);
    observer.observe(section);
  }
}

/** Reads where the page stands, measures what is out of date, and lets the followers write. */
function step(): void {
  const y = window.scrollY;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const moved = y !== page.y;
  const taller = height !== page.height;
  if (width !== page.width) stale = true;
  if (moved) {
    if (now - movedAt > REST) stale = true;
    movedAt = now;
  }
  page.y = y;
  page.width = width;
  page.height = height;

  const list = entries;
  const all = stale;
  stale = false;
  if (all) {
    extent = document.documentElement.scrollHeight;
    watch();
  }
  for (let i = 0; i < list.length; i += 1) {
    const entry = list[i];
    if (!entry.gone && (all || entry.fresh)) entry.follower.measure?.();
  }
  page.max = Math.max(0, extent - height);

  const everyone = all || moved || taller || owed;
  owed = false;
  for (let i = 0; i < list.length; i += 1) {
    const entry = list[i];
    if (entry.gone) continue;
    if (everyone || entry.fresh) entry.follower.frame?.(y);
    entry.fresh = false;
  }
}

function run(time: number, delta: number): void {
  now = time;
  const list = drivers;
  for (let i = 0; i < list.length; i += 1) list[i](time, delta);
  step();
}

/**
 * Something on the page has changed size. The browser reports it after this frame's clock has run and
 * before the frame is painted, with the layout clean: measure and move now, so the frame is painted right.
 */
function settle(): void {
  stale = true;
  step();
  const list = lates;
  for (let i = 0; i < list.length; i += 1) list[i]();
}

export const page = {
  /** How far the page has scrolled, in CSS pixels. Read-only for everyone but this module. */
  y: 0,
  /** The viewport, as `innerWidth` and `innerHeight` report it. */
  width: 0,
  height: 0,
  /** The furthest the page can scroll. */
  max: 0,

  /** Runs `driver` at the head of every frame, before the scroll position is read. */
  before(driver: Driver): () => void {
    drivers = [...drivers, driver];
    return () => {
      drivers = drivers.filter((item) => item !== driver);
    };
  },

  /** Follows the page. The follower is measured, then framed, on the next frame. */
  follow(follower: Follower): () => void {
    const entry: Entry = { follower, fresh: true, gone: false };
    entries = [...entries, entry];
    return () => {
      entry.gone = true;
      entries = entries.filter((item) => item !== entry);
    };
  },

  /**
   * Runs `listener` when the page has been measured again after the frame's clock had already run.
   * For anything drawn outside a follower, such as the water, that must be drawn again to match.
   */
  late(listener: () => void): () => void {
    lates = [...lates, listener];
    return () => {
      lates = lates.filter((item) => item !== listener);
    };
  },

  /** The page has changed shape, or may have: everything is measured again on the next frame. */
  invalidate,

  /** Brings the numbers up to date now, outside the frame's clock. Only for code that must draw at once. */
  sync(): void {
    if (running) step();
  },

  /** Starts the clock. Followers may register before this; they wait for it. Returns the way to stop it. */
  start(): () => void {
    if (running) return () => undefined;
    running = true;
    stale = true;
    owed = true;

    gsap.ticker.add(run, false, true);
    window.addEventListener("resize", invalidate, { passive: true });
    window.addEventListener("load", invalidate);
    const fonts: FontFaceSet | undefined = document.fonts;
    fonts?.addEventListener?.("loadingdone", invalidate);
    observer = new ResizeObserver(settle);
    observer.observe(document.body);

    return () => {
      running = false;
      gsap.ticker.remove(run);
      window.removeEventListener("resize", invalidate);
      window.removeEventListener("load", invalidate);
      fonts?.removeEventListener?.("loadingdone", invalidate);
      observer?.disconnect();
      observer = null;
      watched = new WeakSet<Element>();
    };
  },
};
