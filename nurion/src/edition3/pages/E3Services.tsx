import { useState } from "react";

import { useContent } from "@/cms/public";
import type { CategoryId } from "@/content/catalogue";

import { E3Layout } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { E3ServiceCategoryBody } from "../components/E3ServiceCategoryBody";
import { categoryCoverImage, categoryHeroBanner, e3Catalogue } from "../data";

function E3ServicesContent() {
  const servicesDoc = useContent("services-page");
  const categories = (servicesDoc.categories.length > 0 ? servicesDoc.categories : []).filter(
    (area) => area.id !== "laser-hair-reduction",
  );
  const tabCategories = categories.length > 0 ? categories : e3Catalogue;

  const [selectedCategory, setSelectedCategory] = useState<CategoryId>(
    (tabCategories[0]?.id ?? e3Catalogue[0].id) as CategoryId,
  );

  const activeCmsArea = categories.find((a) => a.id === selectedCategory) ?? categories[0];
  const bundledActive =
    e3Catalogue.find((a) => a.id === (activeCmsArea?.id ?? selectedCategory)) ?? e3Catalogue[0];
  const activeCover = categoryCoverImage(bundledActive);
  const activeHeroBanner = categoryHeroBanner(bundledActive.id);

  return (
    <>
      <E3PageHeader
        eyebrow={servicesDoc.eyebrow || "NURÍON · Services"}
        title={activeCmsArea?.name || bundledActive.name}
        image={activeCover}
        slot={activeCmsArea?.cover}
        src={activeHeroBanner?.src}
        objectPosition={activeHeroBanner?.focus}
      >
        <div className="e3-filter-bar" role="tablist" aria-label="Filter services by category">
          {tabCategories.map((area) => (
            <button
              key={area.id}
              type="button"
              role="tab"
              aria-selected={selectedCategory === area.id}
              className={`e3-filter-pill${selectedCategory === area.id ? " is-active" : ""}`}
              onClick={() => setSelectedCategory(area.id)}
            >
              {area.name}
            </button>
          ))}
        </div>
      </E3PageHeader>

      <E3ServiceCategoryBody
        categoryId={bundledActive.id}
        cmsServices={activeCmsArea?.services}
      />
    </>
  );
}

export function E3Services() {
  return (
    <E3Layout title="Services — NURÍON Beauty & Longevity Lounge">
      <E3ServicesContent />
    </E3Layout>
  );
}
