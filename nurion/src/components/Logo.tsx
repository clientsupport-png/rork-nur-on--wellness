import { LOGO_BOX, LOGO_KANJI, LOGO_LETTERS, LOGO_RING, LOGO_SEAL, LOGO_TAGLINE } from "@/brand/logo";

interface LogoProps {
  className?: string;
  /** Read out in place of the drawing. Leave it out where the name is already stated beside the logo. */
  title?: string;
}

const view = (box: readonly number[]): string => box.join(" ");

function label(title: string | undefined): { role?: "img"; "aria-label"?: string; "aria-hidden"?: true } {
  return title === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": title };
}

/** The emblem: the open brush ring, its two leaves, and 再生 inside it. */
export function Emblem({ className, title }: LogoProps) {
  return (
    <svg className={className} viewBox={view(LOGO_BOX.symbol)} fill="currentColor" focusable="false" {...label(title)}>
      <path d={LOGO_RING} />
      <path d={LOGO_KANJI} />
    </svg>
  );
}

/** The name as the logo draws it, with the emblem standing as its O. */
export function Wordmark({ className, title }: LogoProps) {
  return (
    <svg className={className} viewBox={view(LOGO_BOX.wordmark)} fill="currentColor" focusable="false" {...label(title)}>
      <path d={LOGO_LETTERS} />
      <g className="wordmark__emblem"><path d={LOGO_RING} /><path d={LOGO_KANJI} /></g>
    </svg>
  );
}

const [WORD_X, WORD_Y, WORD_W, WORD_H] = LOGO_BOX.wordmark;
/**
 * The line under the name, measured off the facade sign in the brand deck: capitals about a fifth of the
 * letters' height, standing 0.13 of it below them, and spaced out to the width of the name.
 */
const LINE = {
  /** Type size, in logo units: capitals 0.21 of the letters' height, spaced by a tenth of an em. */
  size: WORD_H * 0.288,
  /** Distance from the foot of the letters to the line's baseline. */
  drop: WORD_H * 0.34,
  /** The widest the line is spaced out to. */
  width: WORD_W * 0.98,
  /** The length the full-size line is drawn for; a longer one is set smaller instead of being squeezed. */
  full: 25,
  /** Room under the baseline for a comma or the tail of a Q. */
  tail: WORD_H * 0.058,
} as const;
/** How wide one spaced capital runs, in ems: what a short line is given, so it is never stretched apart. */
const LINE_ADVANCE = LINE.width / (LINE.full * LINE.size);

interface LockupProps extends LogoProps {
  /** The line set under the name. It is written by the studio, so it is drawn as type, not as a tracing. */
  descriptor: string;
}

/** The lockup: the name with its descriptor beneath it, as on the facade. */
export function Lockup({ className, title, descriptor }: LockupProps) {
  const line = descriptor.trim().toUpperCase();
  const count = Math.max(1, Array.from(line).length);
  const size = LINE.size * Math.min(1, LINE.full / count);
  const length = Math.min(LINE.width, count * size * LINE_ADVANCE);
  const baseline = WORD_Y + WORD_H + LINE.drop;
  const box = [WORD_X, WORD_Y, WORD_W, WORD_H + LINE.drop + LINE.tail];

  return (
    <svg className={className} viewBox={view(box)} fill="currentColor" focusable="false" {...label(title)}>
      <path d={LOGO_LETTERS} />
      <path d={LOGO_RING} />
      <path d={LOGO_KANJI} />
      {line === "" ? null : (
        <text
          x={WORD_X + (WORD_W - length) / 2}
          y={baseline}
          textLength={length}
          lengthAdjust="spacing"
          style={{ fontFamily: "var(--font-sans)", fontSize: size, fontWeight: 600 }}
        >
          {line}
        </text>
      )}
    </svg>
  );
}

/** The monogram: the emblem, ringed by the line it stands for, set twice around it. */
export function Monogram({ className, title }: LogoProps) {
  return (
    <svg className={className} viewBox={view(LOGO_BOX.monogram)} fill="currentColor" focusable="false" {...label(title)}>
      <path d={LOGO_RING} />
      <path d={LOGO_KANJI} />
      <path d={LOGO_TAGLINE} />
      <path d={LOGO_TAGLINE} transform={`rotate(180 ${LOGO_SEAL.cx} ${LOGO_SEAL.cy})`} />
    </svg>
  );
}
