import { X } from "lucide-react";
import { useEffect } from "react";
import { Emblem } from "@/components/Logo";
import type { InterestId } from "@/content/brand";
import { bookPage } from "@/content/visit";
import { scroller } from "@/scroll/scroller";
import { E3ConsultationForm } from "./E3ConsultationForm";

interface E3BookingModalProps {
  open: boolean;
  onClose: () => void;
  defaultInterest?: InterestId;
  defaultCategory?: string;
  defaultService?: string;
  heading?: string;
}

export function E3BookingModal({
  open,
  onClose,
  defaultInterest = "unsure",
  defaultCategory = "",
  defaultService = "",
  heading = bookPage.aside.title,
}: E3BookingModalProps) {
  useEffect(() => {
    if (!open) return;
    scroller.lock("e3-booking-modal");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      scroller.unlock("e3-booking-modal");
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="e3-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="e3-booking-modal-title"
      data-lenis-prevent=""
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="e3-modal e3-modal--glass" data-lenis-prevent="">
        <button
          type="button"
          className="e3-modal__close"
          onClick={onClose}
          aria-label="Close appointment dialog"
        >
          <X size={18} />
        </button>

        <header className="e3-glass-header" style={{ marginBottom: 20 }}>
          <div className="e3-glass-emblem-wrap" aria-hidden="true">
            <Emblem className="e3-glass-emblem" />
          </div>
          <p className="e3-glass-eyebrow">{bookPage.aside.label}</p>
          <h2 id="e3-booking-modal-title" className="e3-glass-title" style={{ fontSize: 32 }}>
            {heading}
          </h2>
          <p className="e3-glass-subtitle">
            Share your preferred care area and time — we will confirm personally.
          </p>
        </header>

        <E3ConsultationForm
          defaultInterest={defaultInterest}
          defaultCategory={defaultCategory}
          defaultService={defaultService}
          compact
          submitLabel={bookPage.confirm}
        />
      </div>
    </div>
  );
}
