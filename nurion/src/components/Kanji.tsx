import { KANJI_SAI, KANJI_SEI, KANJI_VIEWBOX } from "@/brand/kanji";

/** 再 or 生 as a drawing, so the characters never depend on a typeface the reader may not have. */
export function Kanji({ which, className }: { which: "sai" | "sei"; className?: string }) {
  return (
    <svg className={className} viewBox={KANJI_VIEWBOX} fill="currentColor" aria-hidden="true" focusable="false">
      <path d={which === "sai" ? KANJI_SAI : KANJI_SEI} />
    </svg>
  );
}
