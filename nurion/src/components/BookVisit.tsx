import { useContent } from "@/cms/public";
import type { InterestId } from "@/content/brand";
import { useOptionalE3Booking } from "@/edition3/components/E3BookingContext";
import { bookLink } from "@/lib/contactLink";
import { Button } from "./Button";

export function BookVisit({ className, dark = false, interest }: { className?: string; dark?: boolean; interest?: InterestId }) {
  const { bookLabel } = useContent("navigation");
  const booking = useOptionalE3Booking();
  if (booking) {
    return (
      <Button
        className={className}
        variant={dark ? "solid" : "outline"}
        tone={dark ? "yellow" : "ink"}
        onClick={() => booking.openBooking({ interest })}
      >
        {bookLabel}
      </Button>
    );
  }
  return <Button className={className} variant={dark ? "solid" : "outline"} tone={dark ? "yellow" : "ink"}
    href={bookLink(interest)}>{bookLabel}</Button>;
}
