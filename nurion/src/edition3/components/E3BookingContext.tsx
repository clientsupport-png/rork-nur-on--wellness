import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { InterestId } from "@/content/brand";

import { E3BookingModal } from "./E3BookingModal";

export interface BookingPreset {
  interest?: InterestId;
  category?: string;
  service?: string;
  heading?: string;
}

export interface E3BookingContextValue {
  openBooking: (preset?: BookingPreset) => void;
}

const E3BookingContext = createContext<E3BookingContextValue | null>(null);

export function useOptionalE3Booking(): E3BookingContextValue | null {
  return useContext(E3BookingContext);
}

export function useE3Booking(): E3BookingContextValue {
  const ctx = useContext(E3BookingContext);
  if (!ctx) {
    return { openBooking: () => undefined };
  }
  return ctx;
}

export function E3BookingProvider({ children }: { children: ReactNode }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [preset, setPreset] = useState<BookingPreset>({});
  const [instanceId, setInstanceId] = useState(0);

  const openBooking = useCallback((next?: BookingPreset) => {
    setPreset(next ?? {});
    setInstanceId((id) => id + 1);
    setModalOpen(true);
  }, []);

  const closeBooking = useCallback(() => {
    setModalOpen(false);
  }, []);

  const ctxValue = useMemo<E3BookingContextValue>(() => ({ openBooking }), [openBooking]);

  return (
    <E3BookingContext.Provider value={ctxValue}>
      {children}
      <E3BookingModal
        key={instanceId}
        open={modalOpen}
        onClose={closeBooking}
        defaultInterest={preset.interest}
        defaultCategory={preset.category}
        defaultService={preset.service}
        heading={preset.heading}
      />
    </E3BookingContext.Provider>
  );
}
