import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useContent } from "@/cms/public";
import { categoryHref, type CategoryId } from "@/content/catalogue";
import { useExperience } from "@/state/experience";
import { e3Catalogue, e3ServiceHref } from "../data";
import { SHOW_JOURNAL_PAGE, SHOW_LOUNGE_PAGE } from "../featureFlags";
import { useE3Booking } from "./E3BookingContext";
import { E3BrandLogo } from "./E3BrandLogo";

interface E3HeaderProps {
  onOpenBooking: () => void;
}

type OpenMenu = null | "about" | "services" | "contact";

export function E3Header({ onOpenBooking }: E3HeaderProps) {
  const { openBooking } = useE3Booking();
  const navigation = useContent("navigation");
  const servicesDoc = useContent("services-page");
  const categories = servicesDoc.categories.length > 0 ? servicesDoc.categories : e3Catalogue;
  const aboutLabel = navigation.pages[0]?.label || "About Us";
  const servicesLabel = navigation.pages[1]?.label || "Services";
  const loungeLabel = navigation.pages[2]?.label || "The Lounge";
  const journalLabel = navigation.pages[3]?.label || "Journal";
  const contactLabel = navigation.pages[4]?.label || "Contact Us";
  const enquireLabel = navigation.enquireLabel || "Enquire Now";
  const appointmentLabel = navigation.appointmentLabel || "Instant Appointment";

  const { pathname } = useLocation();
  const loading = useExperience((state) => state.phase !== "ready");
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [activeCatId, setActiveCatId] = useState<CategoryId>(categories[0].id);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>(null);
  const [prevPathname, setPrevPathname] = useState(pathname);
  const closeTimerRef = useRef<number | null>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpenMenu(null);
    setDrawerOpen(false);
  }

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 14);
      setOpenMenu((prev) => (prev && y > 36 ? null : prev));
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const enterMenu = (menu: OpenMenu) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpenMenu(menu);
  };

  const leaveMenu = () => {
    closeTimerRef.current = window.setTimeout(() => {
      setOpenMenu(null);
    }, 150);
  };

  const activeCategory = categories.find((c) => c.id === activeCatId) ?? categories[0];

  return (
    <>
      <header className={`e3-header${scrolled ? " is-scrolled" : ""}`} inert={loading}>
        <div
          ref={progressRef}
          className="e3-scroll-progress"
          aria-hidden="true"
        />

        <div className="e3-container e3-header__inner">
          <E3BrandLogo />

          <nav className="e3-nav" aria-label="Primary navigation">
            <Link
              to="/"
              className={`e3-nav__link${pathname === "/" ? " is-active" : ""}`}
            >
              Home
            </Link>

            {/* About Us Dropdown */}
            <div
              className={`e3-nav__item${openMenu === "about" ? " is-open" : ""}`}
              onMouseEnter={() => enterMenu("about")}
              onMouseLeave={leaveMenu}
            >
              <Link
                to="/about"
                className={`e3-nav__link${pathname.startsWith("/about") || pathname.startsWith("/concerns") ? " is-active" : ""}`}
                aria-expanded={openMenu === "about"}
              >
                <span>{aboutLabel}</span>
                <ChevronDown className="e3-nav__chevron" />
              </Link>

              {openMenu === "about" ? (
                <div className="e3-dropdown" role="menu">
                  <Link to="/about" className="e3-dropdown__link" role="menuitem">
                    <span className="e3-dropdown__title">The Brand &amp; Philosophy</span>
                    <span className="e3-dropdown__desc">Saisei — renewal and considered care</span>
                  </Link>
                  <Link to="/about#founders" className="e3-dropdown__link" role="menuitem">
                    <span className="e3-dropdown__title">Our Founders</span>
                    <span className="e3-dropdown__desc">Dr. Ujala Roy, Rajeev Roushan &amp; Rahul Ratn</span>
                  </Link>
                  <Link to="/about#team" className="e3-dropdown__link" role="menuitem">
                    <span className="e3-dropdown__title">Our Team</span>
                    <span className="e3-dropdown__desc">Practitioner-led care, human understanding</span>
                  </Link>
                  <Link to="/concerns" className="e3-dropdown__link" role="menuitem">
                    <span className="e3-dropdown__title">Explore By Concern</span>
                    <span className="e3-dropdown__desc">Skin, hair, movement &amp; recovery starting points</span>
                  </Link>
                </div>
              ) : null}
            </div>

            {/* Services Mega-Dropdown */}
            <div
              className={`e3-nav__item${openMenu === "services" ? " is-open" : ""}`}
              onMouseEnter={() => enterMenu("services")}
              onMouseLeave={leaveMenu}
            >
              <Link
                to="/services"
                className={`e3-nav__link${pathname.startsWith("/services") ? " is-active" : ""}`}
                aria-expanded={openMenu === "services"}
              >
                <span>{servicesLabel}</span>
                <ChevronDown className="e3-nav__chevron" />
              </Link>

              {openMenu === "services" ? (
                <div className="e3-mega" role="menu">
                  <div className="e3-mega__left">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className={`e3-mega__cat${cat.id === activeCategory.id ? " is-active" : ""}`}
                        onMouseEnter={() => setActiveCatId(cat.id)}
                        onFocus={() => setActiveCatId(cat.id)}
                      >
                        <span>{cat.name}</span>
                        <span className="e3-mega__cat-count">{cat.services.length}</span>
                      </button>
                    ))}
                    <Link to="/services" className="e3-mega__all">
                      <span>All Services</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>

                  <div className="e3-mega__right">
                    <div>
                      <div className="e3-mega__head">
                        <div className="e3-mega__heading">{activeCategory.name}</div>
                        <Link to={categoryHref(activeCategory.id)} className="e3-mega__view">
                          <span>View All</span>
                          <ArrowRight size={12} />
                        </Link>
                      </div>

                      <div className="e3-mega__grid" style={{ marginTop: 12 }}>
                        {activeCategory.services.slice(0, 8).map((svc) => (
                          <Link
                            key={svc.slug}
                            to={e3ServiceHref(activeCategory.id, svc.slug)}
                            className="e3-mega__service"
                          >
                            <span>{svc.title}</span>
                            <ArrowRight size={13} style={{ opacity: 0.45, flexShrink: 0 }} />
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div className="e3-mega__note">
                      <span>{activeCategory.tagline}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          openBooking({
                            category: activeCategory.id,
                            heading: activeCategory.consultation,
                          });
                        }}
                        style={{
                          background: "none",
                          border: 0,
                          padding: 0,
                          font: "inherit",
                          color: "var(--e3-clay)",
                          fontWeight: 600,
                          whiteSpace: "nowrap",
                          cursor: "pointer",
                        }}
                      >
                        {activeCategory.consultation || "Book a Consultation"} →
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {SHOW_LOUNGE_PAGE ? (
              <Link
                to="/lounge"
                className={`e3-nav__link${pathname.startsWith("/lounge") ? " is-active" : ""}`}
              >
                {loungeLabel}
              </Link>
            ) : null}

            {SHOW_JOURNAL_PAGE ? (
              <Link
                to="/blogs"
                className={`e3-nav__link${pathname.startsWith("/blogs") || pathname.startsWith("/journal") ? " is-active" : ""}`}
              >
                {journalLabel}
              </Link>
            ) : null}

            {/* Contact Us Dropdown */}
            <div
              className={`e3-nav__item${openMenu === "contact" ? " is-open" : ""}`}
              onMouseEnter={() => enterMenu("contact")}
              onMouseLeave={leaveMenu}
            >
              <Link
                to="/contact"
                className={`e3-nav__link${pathname.startsWith("/contact") ? " is-active" : ""}`}
                aria-expanded={openMenu === "contact"}
              >
                <span>{contactLabel}</span>
                <ChevronDown className="e3-nav__chevron" />
              </Link>

              {openMenu === "contact" ? (
                <div className="e3-dropdown" style={{ left: "auto", right: 0 }} role="menu">
                  <Link to="/contact" className="e3-dropdown__link" role="menuitem">
                    <span className="e3-dropdown__title">Contact &amp; FAQs</span>
                    <span className="e3-dropdown__desc">Ask a question or reach our front desk</span>
                  </Link>
                  <button
                    type="button"
                    className="e3-dropdown__link"
                    role="menuitem"
                    style={{
                      width: "100%",
                      textAlign: "left",
                      background: "none",
                      border: 0,
                      font: "inherit",
                      cursor: "pointer",
                    }}
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenBooking();
                    }}
                  >
                    <span className="e3-dropdown__title">Schedule a Consultation</span>
                    <span className="e3-dropdown__desc">Begin with an unhurried conversation</span>
                  </button>
                  <Link
                    to={SHOW_LOUNGE_PAGE ? "/lounge#visit" : "/contact#locations"}
                    className="e3-dropdown__link"
                    role="menuitem"
                  >
                    <span className="e3-dropdown__title">Dwarka Sector 12-B Lounge</span>
                    <span className="e3-dropdown__desc">NO.58, Second Floor, New Delhi</span>
                  </Link>
                </div>
              ) : null}
            </div>
          </nav>

          <div className="e3-header__actions">
            <Link to="/contact" className="e3-btn e3-btn--outline">
              {enquireLabel}
            </Link>
            <button type="button" className="e3-btn e3-btn--primary" onClick={onOpenBooking}>
              <span>{appointmentLabel}</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <button
            type="button"
            className="e3-menu-toggle"
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <Menu size={20} />
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {drawerOpen ? (
        <>
          <div
            className="e3-drawer-backdrop"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="e3-drawer" aria-label="Mobile navigation">
            <div className="e3-drawer__head">
              <E3BrandLogo onClick={() => setDrawerOpen(false)} />
              <button
                type="button"
                className="e3-menu-toggle"
                style={{ display: "inline-flex" }}
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="e3-drawer__body" data-lenis-prevent="">
              <div className="e3-drawer__card">
                <Link to="/" className="e3-drawer__trigger">
                  <span>Home</span>
                  <ArrowRight size={15} style={{ opacity: 0.5 }} />
                </Link>
              </div>

              <div className="e3-drawer__card">
                <button
                  type="button"
                  className="e3-drawer__trigger"
                  onClick={() => setMobileAccordion(mobileAccordion === "about" ? null : "about")}
                >
                  <span>{aboutLabel}</span>
                  <ChevronDown
                    size={16}
                    style={{
                      transform: mobileAccordion === "about" ? "rotate(180deg)" : "none",
                      transition: "transform 180ms ease",
                    }}
                  />
                </button>
                {mobileAccordion === "about" ? (
                  <div className="e3-drawer__sub">
                    <Link to="/about" className="e3-drawer__sublink">The Brand &amp; Philosophy</Link>
                    <Link to="/about#founders" className="e3-drawer__sublink">Our Founders</Link>
                    <Link to="/about#team" className="e3-drawer__sublink">Our Team</Link>
                    <Link to="/concerns" className="e3-drawer__sublink">Explore By Concern</Link>
                  </div>
                ) : null}
              </div>

              <div className="e3-drawer__card">
                <button
                  type="button"
                  className="e3-drawer__trigger"
                  onClick={() =>
                    setMobileAccordion(mobileAccordion === "services" ? null : "services")
                  }
                >
                  <span>{servicesLabel}</span>
                  <ChevronDown
                    size={16}
                    style={{
                      transform: mobileAccordion === "services" ? "rotate(180deg)" : "none",
                      transition: "transform 180ms ease",
                    }}
                  />
                </button>
                {mobileAccordion === "services" ? (
                  <div className="e3-drawer__sub">
                    <Link to="/services" className="e3-drawer__sublink" style={{ fontWeight: 600 }}>
                      <span>All Services</span>
                      <ArrowRight size={14} />
                    </Link>
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={categoryHref(cat.id)}
                        className="e3-drawer__sublink"
                      >
                        <span>{cat.name}</span>
                        <span style={{ fontSize: 11, opacity: 0.6 }}>{cat.services.length}</span>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>

              {SHOW_LOUNGE_PAGE ? (
                <div className="e3-drawer__card">
                  <Link to="/lounge" className="e3-drawer__trigger">
                    <span>{loungeLabel}</span>
                    <ArrowRight size={15} style={{ opacity: 0.5 }} />
                  </Link>
                </div>
              ) : null}

              {SHOW_JOURNAL_PAGE ? (
                <div className="e3-drawer__card">
                  <Link to="/blogs" className="e3-drawer__trigger">
                    <span>{journalLabel}</span>
                    <ArrowRight size={15} style={{ opacity: 0.5 }} />
                  </Link>
                </div>
              ) : null}

              <div className="e3-drawer__card">
                <Link to="/contact" className="e3-drawer__trigger">
                  <span>{contactLabel}</span>
                  <ArrowRight size={15} style={{ opacity: 0.5 }} />
                </Link>
              </div>
            </div>

            <div className="e3-drawer__foot">
              <Link to="/contact" className="e3-btn e3-btn--outline" style={{ width: "100%" }}>
                {enquireLabel}
              </Link>
              <button
                type="button"
                className="e3-btn e3-btn--primary"
                style={{ width: "100%" }}
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenBooking();
                }}
              >
                <span>{appointmentLabel}</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </aside>
        </>
      ) : null}
    </>
  );
}
