import type Lenis from "lenis";

import { prefersReducedMotion } from "@/lib/env";

import { page } from "./page";

let lenis: Lenis | null = null;
const locks = new Set<string>();

/** How long a glide to an anchor takes, in seconds, and how it slows: the same with or without Lenis. */
const GLIDE = 1.6;
const ease = (t: number): number => 1 - Math.pow(1 - t, 4);

/** A glide in progress on a page that scrolls natively. Calling it ends the glide where it stands. */
let endGlide: (() => void) | null = null;

/**
 * A locked page must not follow a finger. `overflow: hidden` is not enough on every touch browser, so
 * while a lock is held, a drag that starts outside a scrolling overlay goes nowhere.
 */
function holdStill(event: TouchEvent): void {
  if (event.touches.length > 1 || !event.cancelable) return;
  const target = event.target;
  if (target instanceof Element && target.closest("[data-lenis-prevent]") !== null) return;
  event.preventDefault();
}

let holding = false;

function applyLocks(): void {
  const locked = locks.size > 0;
  document.documentElement.classList.toggle("is-locked", locked);
  if (locked) endGlide?.();

  if (lenis !== null) {
    if (locked) lenis.stop();
    else lenis.start();
  }

  // Lenis holds the page itself. Without it, the page is held here.
  const hold = locked && lenis === null;
  if (hold === holding) return;
  holding = hold;
  if (hold) document.addEventListener("touchmove", holdStill, { passive: false });
  else document.removeEventListener("touchmove", holdStill);
}

/** Called by `SmoothScroll` when the Lenis instance is created or destroyed. */
export function bindLenis(instance: Lenis | null): void {
  lenis = instance;
  if (instance !== null) endGlide?.();
  applyLocks();
}

function nativeTop(target: HTMLElement): number {
  const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  return target.getBoundingClientRect().top + window.scrollY - margin;
}

/** Glides a natively scrolling page to `top`. Anything the reader does with the page takes it back. */
function glide(top: number): void {
  endGlide?.();
  const from = window.scrollY;
  const limit = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const to = Math.min(limit, Math.max(0, top));
  if (Math.abs(to - from) < 1) {
    window.scrollTo(0, to);
    return;
  }

  let began = -1;
  const stop = page.before((time) => {
    if (began < 0) began = time;
    const t = Math.min(1, (time - began) / GLIDE);
    window.scrollTo(0, from + (to - from) * ease(t));
    if (t >= 1) endGlide?.();
  });

  const end = (): void => {
    stop();
    window.removeEventListener("wheel", end);
    window.removeEventListener("touchstart", end);
    window.removeEventListener("pointerdown", end);
    window.removeEventListener("keydown", end);
    if (endGlide === end) endGlide = null;
  };
  window.addEventListener("wheel", end, { passive: true });
  window.addEventListener("touchstart", end, { passive: true });
  window.addEventListener("pointerdown", end, { passive: true });
  window.addEventListener("keydown", end);
  endGlide = end;
}

/**
 * The single place that moves the page. Works with Lenis and, where the page scrolls natively (touch
 * screens, reduced motion), without it. Locks are named, so the loader, the menu and the booking drawer
 * can overlap safely.
 */
export const scroller = {
  lock(key: string): void {
    locks.add(key);
    applyLocks();
  },
  unlock(key: string): void {
    locks.delete(key);
    applyLocks();
  },
  scrollTo(target: string | HTMLElement, options: { immediate?: boolean } = {}): void {
    const element = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
    if (element === null) return;
    const immediate = options.immediate === true || prefersReducedMotion();
    if (lenis !== null) {
      lenis.scrollTo(element, {
        immediate,
        // An immediate jump must land even while the page is locked (a deep link behind the loader).
        force: immediate,
        duration: GLIDE,
        easing: ease,
      });
      return;
    }
    if (immediate) {
      endGlide?.();
      window.scrollTo(0, nativeTop(element));
      return;
    }
    // A locked page stays where it is, as it does under Lenis.
    if (locks.size === 0) glide(nativeTop(element));
  },
  toTop(): void {
    endGlide?.();
    if (lenis !== null) lenis.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
  },
};

/**
 * Glides to an in-page target, records it in the address bar and moves focus there, so keyboard and
 * screen-reader users continue from where they landed. Returns false when the target does not exist.
 */
export function goToHash(hash: string, options: { immediate?: boolean; focus?: boolean } = {}): boolean {
  if (!hash.startsWith("#") || hash.length < 2) return false;
  let id: string;
  try {
    id = decodeURIComponent(hash.slice(1));
  } catch {
    return false;
  }
  const target = document.getElementById(id);
  if (target === null) return false;

  scroller.scrollTo(target, { immediate: options.immediate });
  window.history.replaceState(null, "", hash);
  if (options.focus !== false) {
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }
  return true;
}

/** Document-level click handler: every in-page link on the site goes through `goToHash`. */
export function onAnchorClick(event: MouseEvent): void {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const origin = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
  if (!(origin instanceof HTMLAnchorElement)) return;
  const hash = origin.getAttribute("href");
  if (hash === null) return;
  if (goToHash(hash)) event.preventDefault();
}
