import { useContent } from "@/cms/public";
import { cn } from "@/lib/utils";

import type { Consultation } from "./useConsultation";

interface InterestDoorsProps {
  consultation: Consultation;
  /** `chips`: in the page form. `small`: inside the booking drawer. */
  size?: "chips" | "large" | "small";
  className?: string;
}

/**
 * The form's "area of interest" question, asked as the four doors. It is an ordinary radio group: each
 * door is a label around a radio that belongs to the consultation form, wherever the doors stand.
 */
export function InterestDoors({ consultation, size = "large", className }: InterestDoorsProps) {
  const { doors } = useContent('gateways');
  const { form, formId } = consultation;
  const field = form.register("interest");

  if (size === "chips") return (
    <fieldset className={cn("interest interest--chips", className)}>
      <legend className="interest__legend t-label">Area of interest</legend>
      <div className="interest__chips">
        {[...doors, { id: "unsure", name: "Not sure yet" }].map(door => (
          <label key={door.id} className="chip">
            <input {...field} className="chip__input sr-only" type="radio" value={door.id} form={formId} />
            <span className="chip__face">{door.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <fieldset className={cn("interest", `interest--${size}`, className)}>
      <legend className="interest__legend t-label">Area of interest</legend>

      <div className="interest__row">
        {doors.map((door) => (
          <label key={door.id} className="interest__door">
            <input {...field} className="interest__input sr-only" type="radio" value={door.id} form={formId} />
            <span className="interest__arch" aria-hidden="true">
              <span className="interest__index">{door.index}</span>
            </span>
            <span className="interest__name">{door.name}</span>
          </label>
        ))}
      </div>

      <label className="chip interest__unsure">
        <input {...field} className="chip__input sr-only" type="radio" value="unsure" form={formId} />
        <span className="chip__face">Not sure yet</span>
      </label>
    </fieldset>
  );
}
