import { useLayoutEffect, useRef } from "react";

import { SiteImage } from "@/cms/public";
import type { MediaSlot } from "@/cms/registry";
import type { ConceptImage } from "@/content/imagery";
import { useSeen } from "@/hooks/useSeen";
import { prefersReducedMotion } from "@/lib/env";
import { cn } from "@/lib/utils";
import { startDrift } from "@/scroll/drift";

interface PictureProps {
  image: ConceptImage;
  slot: MediaSlot;
  /** The `sizes` attribute: how wide the picture is drawn at each breakpoint. */
  sizes: string;
  /** The frame's shape, as a CSS `aspect-ratio`. Defaults to the picture's own. */
  ratio?: string;
  /** Rounds the head of the frame into an arch. */
  arch?: boolean;
  /** How far the picture drifts inside its frame as the page moves, in percent of its height. */
  drift?: number;
  className?: string;
}

/** A concept image in a frame: uncovered once when it comes into view, then drifting a little with the page. */
export function Picture({ image, slot, sizes, ratio, arch = false, drift = 5, className }: PictureProps) {
  const ref = useRef<HTMLElement>(null);
  const seen = useSeen(ref, { amount: 0.12 });

  useLayoutEffect(() => {
    const figure = ref.current;
    const picture = figure?.querySelector("img") ?? null;
    if (figure === null || picture === null || drift === 0 || prefersReducedMotion()) return undefined;
    return startDrift(figure, picture, drift);
  }, [drift]);

  return (
    <figure ref={ref} className={cn("picture", className)}>
      <div
        className={cn("pic frame-in", arch && "pic--arch")}
        data-play={seen}
        style={{ aspectRatio: ratio ?? `${image.width} / ${image.height}` }}
      >
        <SiteImage image={image} slot={slot} sizes={sizes} loading="lazy" decoding="async" />
      </div>
    </figure>
  );
}
