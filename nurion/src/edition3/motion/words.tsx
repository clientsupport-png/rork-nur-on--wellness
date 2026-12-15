import { Fragment, useLayoutEffect, type RefObject } from "react";

import { prefersReducedMotion } from "@/lib/env";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/**
 * A phrase set as one span per word, so each word can move on its own.
 * The spans are for the eye only: put the full string in `aria-label` on the heading and
 * `aria-hidden` on the element that wraps these words.
 */
export function Words({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  return (
    <>
      {words.map((word, index) => (
        <Fragment key={`${index}-${word}`}>
          <span className="e3-word" data-word="">
            {word}
          </span>
          {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

const HIDDEN = { opacity: 0, y: 14, filter: "blur(8px)" } as const;

/** Word-by-word build: each word rises 14px out of a soft blur. Plays once. */
export function buildWords(words: Element[], delay = 0): gsap.core.Tween {
  return gsap.fromTo(words, HIDDEN, {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    duration: 0.7,
    stagger: 0.07,
    delay,
    ease: "power3.out",
    overwrite: true,
    onComplete: () => {
      // Leave nothing behind: no filter, no transform, no compositing layer.
      gsap.set(words, { clearProps: "opacity,transform,filter,willChange" });
    },
  });
}

/**
 * Plays the word build once, when `inView` (0..1) of the heading's height has entered the viewport.
 * Under reduced motion the words are simply there.
 */
export function useWordBuildInView(ref: RefObject<HTMLElement | null>, inView = 0.25): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return undefined;
    const words = Array.from(el.querySelectorAll("[data-word]"));
    if (words.length === 0) return undefined;

    gsap.set(words, HIDDEN);
    let tween: gsap.core.Tween | null = null;
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: () => `top+=${Math.round(el.offsetHeight * inView)} bottom`,
      once: true,
      onEnter: () => {
        tween = buildWords(words);
      },
    });
    return () => {
      trigger.kill();
      tween?.kill();
      gsap.set(words, { clearProps: "opacity,transform,filter,willChange" });
    };
  }, [ref, inView]);
}
