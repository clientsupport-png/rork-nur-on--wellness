import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

import { trackPixel } from "@/lib/metaPixel";

/** Page views on in-app navigation, service page views, and WhatsApp / phone taps for the Meta Pixel. */
export function MetaPixelEvents() {
  const { pathname } = useLocation();
  const first = useRef(true);

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    // index.html already counted the first page load.
    if (first.current) first.current = false;
    else trackPixel("PageView");
    if (pathname.startsWith("/services/")) {
      trackPixel("ViewContent", { content_category: pathname.split("/").filter(Boolean).pop() });
    }
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      const href = link?.getAttribute("href") ?? "";
      if (/wa\.me|api\.whatsapp\.com/.test(href)) trackPixel("Contact", { content_name: "WhatsApp" });
      else if (href.startsWith("tel:")) trackPixel("Contact", { content_name: "Phone" });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
