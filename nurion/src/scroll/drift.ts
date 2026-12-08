import { page } from "./page";

/**
 * Pictures that drift inside their frames as the page moves.
 *
 * Each frame is measured with the rest of the page; while the page scrolls a picture's place is
 * arithmetic, written as a transform only when it has changed, and not at all while it is off screen.
 */

interface Drifter {
  frame: Element;
  picture: HTMLElement;
  /** How far the picture travels either side of rest, in percent of its own height. */
  amount: number;
  /** In document coordinates. */
  top: number;
  height: number;
  /** The last offset written, in hundredths of a percent. */
  shown: number;
}

const NOT_SHOWN = Number.NaN;

let drifters: Drifter[] = [];
let unfollow: (() => void) | null = null;

function measure(): void {
  const y = page.y;
  const list = drifters;
  for (let i = 0; i < list.length; i += 1) {
    const drifter = list[i];
    const rect = drifter.frame.getBoundingClientRect();
    drifter.top = rect.top + y;
    drifter.height = rect.height;
  }
}

function frame(y: number): void {
  const screen = page.height;
  const list = drifters;
  for (let i = 0; i < list.length; i += 1) {
    const drifter = list[i];
    // Not drawn at this size: there is nothing to move.
    if (drifter.height <= 0) continue;
    // From the frame's top reaching the foot of the screen to its foot leaving the top.
    const through = Math.min(1, Math.max(0, (y - drifter.top + screen) / (drifter.height + screen)));
    const offset = Math.round((2 * through - 1) * drifter.amount * 100);
    if (offset === drifter.shown) continue;
    drifter.shown = offset;
    drifter.picture.style.transform = `translate3d(0, ${offset / 100}%, 0)`;
  }
}

/**
 * Lets `picture` drift inside `frameElement` by `amount` percent of its height either side of rest, as
 * the frame crosses the screen. Returns the way to stop, which sets the picture back.
 */
export function startDrift(frameElement: Element, picture: HTMLElement, amount: number): () => void {
  const drifter: Drifter = { frame: frameElement, picture, amount, top: 0, height: 0, shown: NOT_SHOWN };
  drifters = [...drifters, drifter];
  if (unfollow === null) unfollow = page.follow({ measure, frame });
  page.invalidate();

  return () => {
    drifters = drifters.filter((item) => item !== drifter);
    picture.style.removeProperty("transform");
    if (drifters.length > 0 || unfollow === null) return;
    unfollow();
    unfollow = null;
  };
}
