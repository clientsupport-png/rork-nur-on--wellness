import type { MouseEvent } from "react";

import { cn } from "@/lib/utils";

interface ButtonProps {
  children: string;
  /** `solid`: filled. `outline`: hairline. `line`: text with an underline. */
  variant?: "solid" | "outline" | "line";
  /** `ink` is Deep Brown, for light surfaces; `yellow` is Soft Yellow, for brown; `auto` follows the surface. */
  tone?: "ink" | "yellow" | "auto";
  arrow?: "right" | "down" | "none";
  /**
   * Adds a second face in the inverse tones, laid exactly over the first and clipped away until its
   * owner sets a `clip-path` on `.btn__twin`. For a button that changes tone as a shape passes over it.
   */
  twin?: boolean;
  /** Renders a link when set, a button otherwise. */
  href?: string;
  "aria-label"?: string;
  type?: "button" | "submit";
  form?: string;
  disabled?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  className?: string;
}

function Arrow({ direction }: { direction: "right" | "down" }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true" focusable="false">
      {direction === "right" ? (
        <path d="M2 8h11.5M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.25" />
      ) : (
        <path d="M8 2v11.5M3.5 9 8 13.5 12.5 9" stroke="currentColor" strokeWidth="1.25" />
      )}
    </svg>
  );
}

/** The site's one call-to-action shape. */
export function Button({
  children,
  variant = "solid",
  tone = "ink",
  arrow = "right",
  twin = false,
  href,
  "aria-label": ariaLabel,
  type = "button",
  form,
  disabled,
  onClick,
  className,
}: ButtonProps) {
  const classes = cn("btn", `btn--${variant}`, `btn--${tone}`, className);
  const face = (
    <>
      <span className="btn__label">{children}</span>
      {arrow === "none" ? null : (
        <span className="btn__icon" aria-hidden="true"><Arrow direction={arrow} /></span>
      )}
    </>
  );
  const content = (
    <>
      {face}
      {twin ? (
        <span className="btn__twin" aria-hidden="true">
          {face}
        </span>
      ) : null}
    </>
  );

  if (href !== undefined) {
    return (
      <a className={classes} href={href} aria-label={ariaLabel} onClick={onClick}>
        {content}
      </a>
    );
  }
  return (
    <button className={classes} type={type} form={form} disabled={disabled} aria-label={ariaLabel} onClick={onClick}>
      {content}
    </button>
  );
}
