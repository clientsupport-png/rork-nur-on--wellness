import { MessageCircle, Phone } from "lucide-react";
import { loungeDetails } from "@/content/brand";

export function E3FloatingActions() {
  return (
    <div className="e3-fabs" aria-label="Quick contact actions">
      <a
        href={loungeDetails.whatsAppHref}
        target="_blank"
        rel="noreferrer"
        className="e3-fab e3-fab--wa"
        aria-label="Message NURÍON on WhatsApp"
        title="WhatsApp NURÍON"
      >
        <MessageCircle size={21} />
      </a>
      <a
        href={loungeDetails.phoneHref}
        className="e3-fab e3-fab--call"
        aria-label={`Call NURÍON at ${loungeDetails.phoneDisplay}`}
        title={`Call ${loungeDetails.phoneDisplay}`}
      >
        <Phone size={19} />
      </a>
    </div>
  );
}
