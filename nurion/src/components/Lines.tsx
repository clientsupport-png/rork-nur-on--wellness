import { createElement, Fragment, useRef, type ReactNode } from "react";

import { useLineReveal, type LineRevealOptions } from "@/hooks/useLineReveal";

interface LinesProps extends LineRevealOptions {
  as?: "h1" | "h2" | "h3" | "p" | "div";
  /** One entry per line. Each rises through its own mask. */
  lines: readonly ReactNode[];
  /** Rendered before the lines, for text meant only for assistive technology. */
  prefix?: ReactNode;
  className?: string;
  id?: string;
}

/** Display type set on fixed lines, revealed line by line. Reads as one sentence to assistive technology. */
export function Lines({ as = "div", lines, prefix, className, id, ...reveal }: LinesProps) {
  const ref = useRef<HTMLElement>(null);
  useLineReveal(ref, reveal);

  return createElement(
    as,
    { ref, className, id },
    prefix,
    lines.map((line, index) => (
      <Fragment key={index}>
        {index > 0 ? " " : null}
        <span className="lm">
          <span className="ln">{line}</span>
        </span>
      </Fragment>
    )),
  );
}
