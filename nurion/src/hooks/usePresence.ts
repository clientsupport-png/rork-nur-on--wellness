import { useLayoutEffect, useRef, useState, type RefObject } from "react";

/** Longer than any exit. If the browser never reports one as finished, the overlay is let go anyway. */
const PATIENCE = 1500;

/**
 * Keeps an overlay on the page for as long as it takes to leave.
 *
 * Returns whether to render it. Its entrance and its exit are CSS transitions between each part without
 * and with `data-in="true"`, an attribute set here rather than by React. The browser runs them itself,
 * so a busy page cannot make them stutter, and it turns them round from wherever they are if the overlay
 * is closed while still opening. Once the last of them has ended, the overlay is let go.
 *
 * The attribute is this hook's alone. A stylesheet rule that ends in `*` after an attribute makes the browser
 * restyle everything inside any element whose attribute of that name changes, whichever element the rule meant.
 *
 * The parts have to reach the page in the same render that first draws them. A Radix portal does that only
 * when it is told its `container`; left to find one, it draws its children a render late.
 */
export function usePresence(
  open: boolean,
  parts: readonly RefObject<HTMLElement | null>[],
  onGone?: () => void,
): boolean {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const latest = useRef({ parts, onGone });
  useLayoutEffect(() => {
    latest.current = { parts, onGone };
  });

  useLayoutEffect(() => {
    if (!mounted) return undefined;
    const elements = latest.current.parts
      .map((part) => part.current)
      .filter((element): element is HTMLElement => element !== null);

    if (open) {
      // The closed look has to have been worked out before the open one can be a change from it.
      void elements[0]?.offsetWidth;
      for (const element of elements) element.setAttribute("data-in", "true");
      return undefined;
    }

    for (const element of elements) element.removeAttribute("data-in");

    let waiting = true;
    const done = (): void => {
      if (!waiting) return;
      waiting = false;
      window.clearTimeout(timer);
      setMounted(false);
      latest.current.onGone?.();
    };
    const timer = window.setTimeout(done, PATIENCE);
    // Asking for the animations settles the styles first, so the transitions that have just begun are among them.
    const leaving = elements.flatMap((element) => element.getAnimations());
    if (leaving.length === 0) done();
    else void Promise.allSettled(leaving.map((animation) => animation.finished)).then(done);

    return () => {
      waiting = false;
      window.clearTimeout(timer);
    };
  }, [open, mounted]);

  return mounted;
}
