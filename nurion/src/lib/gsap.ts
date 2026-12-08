import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText, CustomEase);

// One motion vocabulary for the whole site.
CustomEase.create("nurion.out", "0.16, 1, 0.3, 1");
CustomEase.create("nurion.inOut", "0.77, 0, 0.175, 1");
CustomEase.create("nurion.soft", "0.23, 1, 0.32, 1");

gsap.defaults({ ease: "nurion.out", duration: 1 });

export { gsap, SplitText };
