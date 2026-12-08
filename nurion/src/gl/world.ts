/**
 * The page's side of the water stage: a handful of plain numbers the DOM writes and the stage reads on
 * every frame. Nothing here touches three.js, so it costs the first bundle nothing.
 */

/** One water view per door, followed by the full-bleed page view. */
export const DOOR_COUNT = 4;
export const VIEW_MAIN = DOOR_COUNT;
/** Reuses a door's camera slot while the full-width page is showing. */
export const VIEW_DAYLIGHT = 0;
/** Point in an arch (from its top) that the camera passes through. */
export const DOOR_AIM = 0.56;

export interface Drop {
  /** Where it lands on the water, in metres. The symbol's ring is centred on the origin, radius 1. */
  x: number;
  z: number;
  /** 1 is a single drop of water. */
  strength: number;
  /** Which view it belongs to. */
  view: number;
}

export const world = {
  /** The opening is independent of the water camera. */
  intro: 1,
  /** How far each door has faded back into the wall, 0–1. The others do, while one opens. */
  doorDim: Array<number>(DOOR_COUNT).fill(0),
  /** The door the pointer or keyboard focus rests on, or -1. */
  doorHover: -1,
  /**
   * The window that has left the wall and is pinned to the screen: which door it belongs to (-1 when all
   * stand in the wall), its projection in viewport pixels, and how close the camera is to the threshold
   * (dolly, 0–1). Once inside, the arch has cleared the screen and the water responds to touch.
   */
  travel: { index: -1, left: 0, top: 0, width: 0, height: 0, dolly: 0, inside: false },
  /** Drops waiting to land. The stage empties this every frame. */
  drops: [] as Drop[],
};

/** Lets a drop fall on the water. Safe to call before the stage exists: the first few are kept. */
export function letDrop(x: number, z: number, strength = 1, view: number = VIEW_MAIN): void {
  if (world.drops.length < 12) world.drops.push({ x, z, strength, view });
}

export interface WindowRect {
  left: number;
  top: number;
  width: number;
  height: number;
}
