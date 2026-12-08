import { useEffect, useRef, useState, type ReactNode } from "react";

interface E3RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** "soft" uses a calm 14px rise; "veil" uses a subtle editorial clip-path & image settle. */
  variant?: "soft" | "veil";
}

export function E3Reveal({
  children,
  className = "",
  delay = 0,
  variant = "soft",
}: E3RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "0px 0px -44px 0px", threshold: 0.06 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`e3-reveal${variant === "veil" ? " e3-reveal--veil" : ""}${visible ? " is-visible" : ""}${className ? ` ${className}` : ""}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
