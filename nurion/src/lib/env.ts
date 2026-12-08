import { useSyncExternalStore } from "react";

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
export const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
export const DESKTOP_NAV_QUERY = "(min-width: 1024px)";

function matches(query: string): boolean {
  return typeof window !== "undefined" && window.matchMedia(query).matches;
}

export const prefersReducedMotion = (): boolean => matches(REDUCED_MOTION_QUERY);
export const hasFinePointer = (): boolean => matches(FINE_POINTER_QUERY);

/** Small screens and touch-first devices get the lighter 3D path. */
export const isCompactDevice = (): boolean =>
  matches("(max-width: 820px)") || matches("(pointer: coarse) and (max-width: 1180px)");

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

let webgl2: boolean | null = null;

/** Probes for WebGL2 once, then releases the probe context. */
export function supportsWebGL2(): boolean {
  if (webgl2 !== null) return webgl2;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2");
    webgl2 = context !== null;
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webgl2 = false;
  }
  return webgl2;
}

/** Radius, in CSS pixels, of the loader's ring. The 3D form is born inside it. */
export function loaderRingRadius(width: number, height: number): number {
  return Math.max(88, Math.min(148, Math.min(width, height) * 0.15));
}
