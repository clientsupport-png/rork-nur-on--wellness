import { useEffect, useState, type RefObject } from "react";

import { arrive } from "@/scroll/arrive";

interface SeenOptions {
  /** How much of the element must be on screen, as a fraction of its area. */
  amount: number;
  /** A fraction of the screen's height taken off its foot: the element has to come this much further. */
  inset?: number;
  /** False when something else decides: nothing is watched. */
  watching?: boolean;
}

/** True, and for good, once the page has brought the element far enough onto the screen. */
export function useSeen(ref: RefObject<Element | null>, { amount, inset = 0, watching = true }: SeenOptions): boolean {
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!watching || element === null) return undefined;
    return arrive(element, { amount, inset }, () => setSeen(true));
  }, [ref, amount, inset, watching]);

  return seen;
}
