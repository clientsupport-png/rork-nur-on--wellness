import { useCallback, useEffect, useLayoutEffect, useState } from "react";

import { Loader } from "@/components/Loader";
import { WaterScroll } from "@/components/Water";
import { CONTACT_FORM_HASH } from "@/lib/contactLink";
import { page } from "@/scroll/page";
import { goToHash } from "@/scroll/scroller";
import { Finale } from "@/sections/Finale";
import { Hour } from "@/sections/Hour";
import { experience, useExperience } from "@/state/experience";

import { useE3Booking } from "../components/E3BookingContext";
import { E3Footer } from "../components/E3Footer";
import { E3Header } from "../components/E3Header";
import { E3StickyOverlapDeck } from "../components/E3StickyOverlapDeck";
import { E3ContactSection } from "../sections/E3ContactSection";
import { E3EightAreasSection } from "../sections/E3EightAreasSection";
import { E3FavouritePairingsSection } from "../sections/E3FavouritePairingsSection";
import { E3GuestStoriesSection } from "../sections/E3GuestStoriesSection";
import { E3Hero } from "../sections/E3Hero";
import { E3EnvironmentSection } from "../sections/E3EnvironmentSection";
import { E3JournalSection } from "../sections/E3JournalSection";
import { E3NurionMenuSection } from "../sections/E3NurionMenuSection";
import { E3SaiseiMethodSection } from "../sections/E3SaiseiMethodSection";
import { E3SaiseiSection } from "../sections/E3SaiseiSection";
import { E3StoriesSection } from "../sections/E3StoriesSection";
import { E3TechnologySection } from "../sections/E3TechnologySection";

/**
 * Edition 3's homepage pairs Edition 3's editorial header and dark-brown footer
 * with the WebGL water scroll and all 12 homepage sections.
 */
export function E3Home() {
  const phase = useExperience((state) => state.phase);
  const glFailed = useExperience((state) => state.glFailed);
  const { openBooking } = useE3Booking();
  const [loaderDone, setLoaderDone] = useState(() => experience.get().phase === "ready");
  const handleLoaderDone = useCallback(() => setLoaderDone(true), []);

  useLayoutEffect(() => {
    experience.set({ menuOpen: false, roomOpen: false, night: false, yellow: false });
  }, []);

  useEffect(() => {
    if (phase !== "ready") return;
    page.invalidate();
    if (window.location.hash.length > 1) {
      const hash = window.location.hash;
      goToHash(hash, { immediate: true, focus: hash === CONTACT_FORM_HASH });
    }
  }, [phase]);

  useEffect(() => {
    document.title = "NURÍON — Beauty & Longevity Lounge · Dwarka, New Delhi";
  }, []);

  useEffect(() => {
    page.invalidate();
  }, [glFailed]);

  return (
    <>
      <a className="skip-link" href="#main" inert={phase !== "ready"}>
        Skip to content
      </a>

      <E3Header onOpenBooking={() => openBooking()} />

      <WaterScroll variant="home" inert={phase !== "ready"}>
        <main id="main" className="home-main">
          <E3Hero onOpenBooking={() => openBooking()} />
          <E3StickyOverlapDeck
            saisei={<E3SaiseiSection onOpenBooking={() => openBooking()} />}
            menu={<E3NurionMenuSection />}
            next={<E3EightAreasSection />}
          />
          <E3SaiseiMethodSection onOpenBooking={() => openBooking()} />
          <E3FavouritePairingsSection />
          <E3TechnologySection />
          <Hour />
          <E3GuestStoriesSection />
          <E3EnvironmentSection />
          <E3StoriesSection />
          <E3JournalSection />
          <E3ContactSection />
          <Finale />
        </main>
        <E3Footer onOpenBooking={() => openBooking()} />
      </WaterScroll>

      {loaderDone ? null : <Loader onDone={handleLoaderDone} />}
    </>
  );
}
