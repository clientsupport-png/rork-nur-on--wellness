import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { page } from "@/scroll/page";
import { goToHash, scroller } from "@/scroll/scroller";
import { experience } from "@/state/experience";
import { useE3Booking } from "./E3BookingContext";
import { E3FloatingActions } from "./E3FloatingActions";
import { E3Footer } from "./E3Footer";
import { E3Header } from "./E3Header";

export { useE3Booking } from "./E3BookingContext";

interface E3LayoutProps {
  children: ReactNode;
  fullBleed?: boolean;
  title?: string;
}

export function E3Layout({ children, fullBleed = false, title }: E3LayoutProps) {
  const { pathname, hash } = useLocation();
  const { openBooking } = useE3Booking();

  useEffect(() => {
    document.title = title ?? "NURÍON — Beauty & Longevity Lounge · Dwarka, New Delhi";
  }, [title]);

  useEffect(() => {
    experience.set({ phase: "ready", menuOpen: false, roomOpen: false, night: false, yellow: false });
  }, []);

  useEffect(() => {
    page.invalidate();
    if (hash) {
      if (goToHash(hash, { immediate: true, focus: false })) return;
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    scroller.toTop();
  }, [pathname, hash]);

  return (
    <div className={`e3-root${fullBleed ? " e3-root--home" : ""}`}>
      <E3Header onOpenBooking={() => openBooking()} />
      {fullBleed ? (
        <div className="e3-main e3-main--home page">{children}</div>
      ) : (
        <main className="e3-main">{children}</main>
      )}
      <E3Footer onOpenBooking={() => openBooking()} />
      <E3FloatingActions />
    </div>
  );
}
