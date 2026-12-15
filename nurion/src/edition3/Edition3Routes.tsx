import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation, useParams, useSearchParams } from "react-router-dom";

import { Metadata } from "@/cms/Metadata";
import { PublishedEdition } from "@/cms/public";
import type { InterestId } from "@/content/brand";
import { categoryHref, legacyCategories } from "@/content/catalogue";
import { SmoothScroll } from "@/scroll/SmoothScroll";

import { E3BookingProvider, useE3Booking } from "./components/E3BookingContext";
import { findServiceEntry } from "./data";
import { E3ContentProvider } from "./E3ContentProvider";
import { E3About } from "./pages/E3About";
import { E3Article } from "./pages/E3Article";
import { E3Concerns } from "./pages/E3Concerns";
import { E3Contact } from "./pages/E3Contact";
import { E3Home } from "./pages/E3Home";
import { E3Journal } from "./pages/E3Journal";
import { E3Lounge } from "./pages/E3Lounge";
import { E3NotFound } from "./pages/E3NotFound";
import { E3ServiceCategory } from "./pages/E3ServiceCategory";
import { E3Services } from "./pages/E3Services";

const Admin = lazy(() => import("../admin/Admin"));
const Preview = lazy(() => import("../admin/Preview"));

function E3LegacyJournal() {
  const { slug } = useParams();
  const { search, hash } = useLocation();
  return (
    <Navigate
      to={{ pathname: slug ? `/blogs/${encodeURIComponent(slug)}` : "/blogs", search, hash }}
      replace
    />
  );
}

function E3LegacyAbout({ section }: { section: "philosophy" | "team" }) {
  const { search, hash } = useLocation();
  const anchor = hash === "#philosophy-close-title" ? "#team" : hash || `#${section}`;
  return <Navigate to={{ pathname: "/about", search, hash: anchor }} replace />;
}

/** Where a service lives now: its card on the category page. */
function serviceCardLocation(categoryId: string, slug: string, search: string) {
  return { pathname: categoryHref(categoryId as Parameters<typeof categoryHref>[0]), search, hash: `#${slug}` };
}

/** Old one-page-per-service addresses land on the service's card in its category. */
function E3RetiredServiceDetail() {
  const { category = "", slug = "" } = useParams();
  const { search } = useLocation();
  const found = findServiceEntry(slug);
  if (found) return <Navigate to={serviceCardLocation(found.area.id, found.item.slug, search)} replace />;
  return <Navigate to={{ pathname: `/services/category/${encodeURIComponent(category)}`, search }} replace />;
}

function E3LegacyService() {
  const { slug = "" } = useParams();
  const { search } = useLocation();
  const found = findServiceEntry(slug);
  if (!found) return wrap(<E3NotFound />);
  return (
    <Navigate
      to={serviceCardLocation(found.area.id, found.item.slug, search)}
      replace
    />
  );
}

function E3ServiceCategoryRoute() {
  const { category } = useParams();
  const { search, hash } = useLocation();
  if (category === "begin-here") {
    return <Navigate to={{ pathname: "/services", search }} replace />;
  }
  if (category === "laser-hair-reduction") {
    if (hash) {
      const found = findServiceEntry(hash.slice(1));
      if (found) {
        return (
          <Navigate
            to={serviceCardLocation(found.area.id, found.item.slug, search)}
            replace
          />
        );
      }
    }
    return <Navigate to={{ pathname: categoryHref("advanced-aesthetics"), search, hash }} replace />;
  }
  if (category && Object.prototype.hasOwnProperty.call(legacyCategories, category)) {
    const mapped = legacyCategories[category as keyof typeof legacyCategories];
    if (hash) {
      const found = findServiceEntry(hash.slice(1));
      if (found) {
        return (
          <Navigate
            to={serviceCardLocation(found.area.id, found.item.slug, search)}
            replace
          />
        );
      }
    }
    return <Navigate to={{ pathname: categoryHref(mapped), search, hash }} replace />;
  }
  return wrap(<E3ServiceCategory key={category} />);
}

const wrap = (content: ReactNode) => (
  <PublishedEdition>
    <E3ContentProvider>
      <SmoothScroll>{content}</SmoothScroll>
    </E3ContentProvider>
  </PublishedEdition>
);

const VALID_INTERESTS: readonly InterestId[] = ["expert-care", "pause", "move", "longevity", "unsure"];

function E3LegacyBookRedirect() {
  const [params] = useSearchParams();
  const { openBooking } = useE3Booking();
  const rawInterest = params.get("interest");
  const interest: InterestId | undefined =
    rawInterest && VALID_INTERESTS.includes(rawInterest as InterestId)
      ? (rawInterest as InterestId)
      : undefined;
  const category = params.get("category") ?? undefined;
  const service = params.get("service") ?? undefined;

  useEffect(() => {
    openBooking({ interest, category, service });
  }, [openBooking, interest, category, service]);

  return <Navigate to="/" replace />;
}

export function Edition3Routes() {
  return (
    <E3BookingProvider>
      <Suspense fallback={null}>
        <Routes>
          <Route
            path="/"
            element={wrap(
              <>
                <Metadata />
                <E3Home />
              </>,
            )}
          />
          <Route path="/book" element={<E3LegacyBookRedirect />} />
        <Route path="/services" element={wrap(<E3Services />)} />
        <Route path="/services/category/:category" element={<E3ServiceCategoryRoute />} />
        <Route
          path="/services/category/:category/:slug"
          element={<E3RetiredServiceDetail />}
        />
        <Route path="/services/:slug" element={<E3LegacyService />} />
        <Route path="/lounge" element={wrap(<E3Lounge />)} />
        <Route path="/concerns" element={wrap(<E3Concerns />)} />
        <Route path="/about" element={wrap(<E3About />)} />
        <Route path="/our-philosophy" element={<E3LegacyAbout section="philosophy" />} />
        <Route path="/team" element={<E3LegacyAbout section="team" />} />
        <Route path="/blogs" element={wrap(<E3Journal />)} />
        <Route path="/blogs/:slug" element={wrap(<E3Article />)} />
        <Route path="/journal" element={<E3LegacyJournal />} />
        <Route path="/journal/:slug" element={<E3LegacyJournal />} />
        <Route path="/contact" element={wrap(<E3Contact />)} />
        <Route path="/admin/preview" element={<Preview />} />
        <Route path="/admin/*" element={<Admin />} />
          <Route path="*" element={wrap(<E3NotFound />)} />
        </Routes>
      </Suspense>
    </E3BookingProvider>
  );
}
