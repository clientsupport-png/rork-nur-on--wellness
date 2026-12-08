import { page } from "./page";

/**
 * Things that arrive once, when the page reaches them.
 *
 * Every one of them is measured in the same pass as the rest of the page and checked with arithmetic
 * while it scrolls, so nothing observes the layout on its own and nothing reads it during a frame.
 */

/** `line`: arrives when its top edge has risen to `at`, a fraction of the screen's height from the top. */
interface LineRule {
  at: number;
}

/**
 * `share`: arrives when `amount` of it, a fraction of its area, is on screen. `inset` takes a fraction
 * of the screen's height off the foot of the screen, so it has to come a little further before it counts.
 */
interface ShareRule {
  amount: number;
  inset?: number;
}

export type ArriveRule = LineRule | ShareRule;

interface Watcher {
  element: Element;
  /** Negative for a share rule. */
  at: number;
  amount: number;
  inset: number;
  arrive: () => void;
  /** In document coordinates. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** It takes part in the layout: not `display: none`, nor inside something that is. */
  drawn: boolean;
  measured: boolean;
  gone: boolean;
}

/** Something this tall can never show its share of itself. Filling this much of the screen is enough. */
const ENOUGH = 0.5;

let watchers: Watcher[] = [];
let unfollow: (() => void) | null = null;

function measure(): void {
  const y = page.y;
  const list = watchers;
  for (let i = 0; i < list.length; i += 1) {
    const watcher = list[i];
    const rect = watcher.element.getBoundingClientRect();
    watcher.left = rect.left;
    watcher.top = rect.top + y;
    watcher.width = rect.width;
    watcher.height = rect.height;
    watcher.drawn = rect.width > 0 || rect.height > 0 || watcher.element.getClientRects().length > 0;
    watcher.measured = true;
  }
}

function hasArrived(watcher: Watcher, y: number, atFoot: boolean): boolean {
  const screen = page.height;

  if (watcher.at >= 0) {
    // Text that is not drawn has nothing to wait for: if it is ever shown, it is shown whole.
    if (!watcher.drawn) return true;
    if (y + screen * watcher.at >= watcher.top) return true;
    // At the foot of the page nothing can rise any further.
    return atFoot && y + screen > watcher.top;
  }

  if (!watcher.drawn) return false;
  const foot = y + screen * (atFoot ? 1 : 1 - watcher.inset);
  const top = Math.max(watcher.top, y);
  const bottom = Math.min(watcher.top + watcher.height, foot);
  const left = Math.max(watcher.left, 0);
  const right = Math.min(watcher.left + watcher.width, page.width);
  if (bottom < top || right < left) return false;

  // A hairline not yet drawn has no area: being on screen is all that can be asked of it.
  const area = watcher.width * watcher.height;
  if (area <= 0) return true;
  const seen = (bottom - top) * (right - left);
  if (seen <= 0) return false;
  if (atFoot) return true;
  return seen / area >= watcher.amount || bottom - top >= (foot - y) * ENOUGH;
}

function frame(y: number): void {
  const list = watchers;
  const atFoot = page.max > 0 && y >= page.max - 2;
  let arrived = 0;
  for (let i = 0; i < list.length; i += 1) {
    const watcher = list[i];
    if (watcher.gone || !watcher.measured || !hasArrived(watcher, y, atFoot)) continue;
    watcher.gone = true;
    arrived += 1;
    watcher.arrive();
  }
  if (arrived > 0) prune();
}

function prune(): void {
  watchers = watchers.filter((watcher) => !watcher.gone);
  if (watchers.length > 0 || unfollow === null) return;
  unfollow();
  unfollow = null;
}

/**
 * Calls `onArrive` once, when the page has brought `element` far enough onto the screen, or at once if
 * it is already there. Returns the way to stop waiting.
 */
export function arrive(element: Element, rule: ArriveRule, onArrive: () => void): () => void {
  const line = "at" in rule;
  const watcher: Watcher = {
    element,
    at: line ? rule.at : -1,
    amount: line ? 0 : rule.amount,
    inset: line ? 0 : (rule.inset ?? 0),
    arrive: onArrive,
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    drawn: false,
    measured: false,
    gone: false,
  };
  watchers = [...watchers, watcher];
  if (unfollow === null) unfollow = page.follow({ measure, frame });
  // The page is measured again on the next frame, this newcomer with it.
  page.invalidate();

  return () => {
    if (watcher.gone) return;
    watcher.gone = true;
    prune();
  };
}
