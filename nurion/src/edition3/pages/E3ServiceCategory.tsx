import { Link, useParams } from "react-router-dom";

import { useContent } from "@/cms/public";
import { categoryHref } from "@/content/catalogue";

import { E3Layout } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { E3ServiceCategoryBody } from "../components/E3ServiceCategoryBody";
import { categoryCoverImage, categoryHeroBanner, e3Catalogue } from "../data";
import { E3NotFound } from "./E3NotFound";

function E3ServiceCategoryContent() {
  const { category } = useParams();
  const servicesDoc = useContent("services-page");
  const area = e3Catalogue.find((c) => c.id === category);

  if (!area) return <E3NotFound />;

  const cmsArea = servicesDoc.categories.find((c) => c.id === area.id);
  const areaName = cmsArea?.name || area.name;
  const heroBanner = categoryHeroBanner(area.id);

  return (
    <>
      <E3PageHeader
        eyebrow={servicesDoc.eyebrow || "Nurion · Services"}
        title={areaName}
        image={categoryCoverImage(area)}
        slot={cmsArea?.cover}
        src={heroBanner?.src}
        objectPosition={heroBanner?.focus}
      >
        <div className="e3-filter-bar" aria-label="Switch service category">
          {e3Catalogue.map((cat) => {
            const cmsCat = servicesDoc.categories.find((c) => c.id === cat.id);
            return (
              <Link
                key={cat.id}
                to={categoryHref(cat.id)}
                className={`e3-filter-pill${cat.id === area.id ? " is-active" : ""}`}
              >
                {cmsCat?.name || cat.name}
              </Link>
            );
          })}
        </div>
      </E3PageHeader>

      <E3ServiceCategoryBody categoryId={area.id} cmsServices={cmsArea?.services} />
    </>
  );
}

export function E3ServiceCategory() {
  const { category } = useParams();
  const area = e3Catalogue.find((c) => c.id === category);
  return (
    <E3Layout
      title={area ? `${area.name} — Nurion Beauty & Longevity Lounge` : "Page Not Found — Nurion"}
    >
      <E3ServiceCategoryContent />
    </E3Layout>
  );
}
