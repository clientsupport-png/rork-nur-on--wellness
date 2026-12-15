import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText, CustomEase, ScrollTrigger);

// One motion vocabulary for the whole site.
CustomEase.create("nurion.out", "0.16, 1, 0.3, 1");
CustomEase.create("nurion.inOut", "0.77, 0, 0.175, 1");
CustomEase.create("nurion.soft", "0.23, 1, 0.32, 1");

gsap.defaults({ ease: "nurion.out", duration: 1 });

// Photos and late content change the page's height after load. Scroll-linked motion is measured
// against the page, so measure again when its height settles, not only on resize.
if (typeof window !== "undefined" && "ResizeObserver" in window) {
  let timer = 0;
  let height = 0;
  const observer = new ResizeObserver(() => {
    const next = document.documentElement.scrollHeight;
    if (Math.abs(next - height) < 2) return;
    height = next;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => ScrollTrigger.refresh(), 250);
  });
  const watch = () => observer.observe(document.body);
  if (document.body) watch();
  else document.addEventListener("DOMContentLoaded", watch, { once: true });
}

export { gsap, ScrollTrigger, SplitText };
