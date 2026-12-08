import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import { useContent } from "@/cms/public";

import { E3Layout } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";

function E3NotFoundContent() {
  const notFound = useContent("not-found");
  return (
    <E3PageHeader
      eyebrow={notFound.eyebrow || "404"}
      title={notFound.title || "Page Not Found"}
    >
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 26 }}>
        <Link to="/" className="e3-btn e3-btn--primary e3-btn--lg">
          <span>{notFound.button || "Back to Home"}</span>
          <ArrowRight size={15} />
        </Link>
        <Link to="/services" className="e3-btn e3-btn--outline e3-btn--lg">
          <span>{notFound.secondaryCta || "Explore Services"}</span>
        </Link>
      </div>
    </E3PageHeader>
  );
}

export function E3NotFound() {
  return (
    <E3Layout title="Page Not Found — NURÍON">
      <E3NotFoundContent />
    </E3Layout>
  );
}
