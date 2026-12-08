import "@fontsource/dm-serif-display/400.css";
import "@fontsource/dm-serif-display/400-italic.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/dm-sans";
import "lenis/dist/lenis.css";

import "./index.css";
import "./styles/chrome.css";
import "./styles/sections.css";
import "./styles/passages.css";
import "./styles/form.css";
import "./styles/home.css";
import "./styles/editorial.css";
import "./styles/pages.css";
import "./styles/blogs.css";
import "./styles/service-editorial.css";
import "./styles/about.css";
import "./styles/navigation.css";
import "./styles/water-scroll.css";
import "./edition3/edition3.css";

import { createRoot } from "react-dom/client";

import App from "./App.tsx";

// A tab left open across a deploy can request a chunk the new build no longer serves.
window.addEventListener("vite:preloadError", (event) => {
  try {
    const key = "nurion:chunk-reload";
    const now = Date.now();
    if (now - Number(sessionStorage.getItem(key)) < 60_000) return;
    sessionStorage.setItem(key, String(now));
    event.preventDefault();
    window.location.reload();
  } catch {
    // If storage is unavailable, let the error surface rather than risk a reload loop.
  }
});

document.documentElement.dataset.siteEdition = "edition3";

createRoot(document.getElementById("root")!).render(<App />);

const url = new URL(window.location.href);
if (url.searchParams.has("__nurion_startup_retry")) {
  url.searchParams.delete("__nurion_startup_retry");
  try {
    window.history.replaceState(window.history.state, "", url);
  } catch {
    // A locked-down embed can still display the app without cleaning its URL.
  }
}
