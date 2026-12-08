import { Link } from "react-router-dom";
import { Wordmark } from "@/components/Logo";
import { brand } from "@/content/brand";

interface E3BrandLogoProps {
  dark?: boolean;
  onClick?: () => void;
}

export function E3BrandLogo({ dark = false, onClick }: E3BrandLogoProps) {
  return (
    <Link
      to="/"
      className={`e3-logo${dark ? " e3-logo--dark" : ""}`}
      aria-label={`${brand.name} — ${brand.descriptor}`}
      onClick={onClick}
    >
      <Wordmark className="e3-logo__wordmark" />
    </Link>
  );
}
