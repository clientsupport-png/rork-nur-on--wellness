import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import { E3Layout } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";

export function E3NotFound() {
  return (
    <E3Layout title="Page Not Found — NURÍON">
      <E3PageHeader
        eyebrow="404"
        title="Page Not Found"
      >
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 26 }}>
          <Link to="/" className="e3-btn e3-btn--primary e3-btn--lg">
            <span>Back to Home</span>
            <ArrowRight size={15} />
          </Link>
          <Link to="/services" className="e3-btn e3-btn--outline e3-btn--lg">
            <span>Explore Services</span>
          </Link>
        </div>
      </E3PageHeader>
    </E3Layout>
  );
}
