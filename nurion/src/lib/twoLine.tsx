import type { ReactNode } from "react";

/** A two-line heading as the brand sets it: DM Serif Display, the first line upright and the second in its italic. */
export function twoLine(title: readonly string[]): ReactNode[] {
  return title.map((line, index) =>
    index === 0 ? (
      line
    ) : (
      <em key={line} className="it">
        {line}
      </em>
    ),
  );
}
