import { useSyncExternalStore } from "react";

/** `loading`: the loader covers the page. `opening`: the emblem is landing. `ready`: free to scroll. */
export type Phase = "loading" | "opening" | "ready";

export interface ExperienceState {
  phase: Phase;
  /** The WebGL stage has drawn its first frames. */
  glReady: boolean;
  /** WebGL is unavailable or failed; CSS fallbacks take over. */
  glFailed: boolean;
  menuOpen: boolean;
  /** One of the four doors has opened into the shared room. */
  roomOpen: boolean;
  /** The page has turned to night: from the conversation to the end. */
  night: boolean;
  /** The Soft Yellow passage is under the navigation. */
  yellow: boolean;
}

let state: ExperienceState = {
  phase: "loading",
  glReady: false,
  glFailed: false,
  menuOpen: false,
  roomOpen: false,
  night: false,
  yellow: false,
};

/** The page's surfaces, as `index.css` names them. */
const OFF_WHITE = "#FAF8F3";
const BROWN = "#3B2414";
const YELLOW = "#F4E1A7";

const listeners = new Set<() => void>();

function reflect(next: ExperienceState): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  // Strictly true or false: `toggle` given anything else flips the class instead of setting it.
  const mark = (name: string, on: boolean): void => {
    root.classList.toggle(name, on === true);
  };
  root.dataset.phase = next.phase;
  mark("no-webgl", next.glFailed);
  mark("is-menu-open", next.menuOpen);
  mark("is-room-open", next.roomOpen);
  mark("is-night", next.night);
  mark("is-yellow", next.yellow);

  // Browser chrome follows whatever is under it: the menu, the night, the yellow passage, or off-white.
  let colour = OFF_WHITE;
  if (next.menuOpen) colour = BROWN;
  else if (next.night) colour = BROWN;
  else if (next.yellow) colour = YELLOW;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", colour);
}

/** A tiny external store: the loader, the stage, the nav and the doors all read from it. */
export const experience = {
  get: (): ExperienceState => state,
  set(patch: Partial<ExperienceState>): void {
    state = { ...state, ...patch };
    reflect(state);
    listeners.forEach((listener) => listener());
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** Select a primitive slice of the experience state. */
export function useExperience<T>(selector: (snapshot: ExperienceState) => T): T {
  return useSyncExternalStore(
    experience.subscribe,
    () => selector(experience.get()),
    () => selector(experience.get()),
  );
}
