import { ChevronDown } from "lucide-react";
import { useId, type ReactNode } from "react";
import { useWatch, type UseFormRegisterReturn } from "react-hook-form";

import { e3Catalogue } from "@/edition3/data";
import type { Consultation } from "./useConsultation";

function SelectField({ id, label, error, registration, children }: {
  id: string;
  label: string;
  error?: string;
  registration: UseFormRegisterReturn;
  children: ReactNode;
}) {
  const errorId = `${id}-error`;
  return (
    <div className="field" data-invalid={error ? "true" : undefined}>
      <label className="field__label t-label" htmlFor={id}>{label}</label>
      <div className="cf__select">
        <select {...registration} id={id} className="field__input"
          aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}>
          {children}
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </div>
      {error && <p className="field__error" id={errorId}>{error}</p>}
    </div>
  );
}

/** The same catalogue and category names as the Services directory. */
export function ServiceCategoryFields({ consultation, noCategoryLabel }: { consultation: Consultation; noCategoryLabel: string }) {
  const uid = useId();
  const { control, register, setValue, clearErrors, formState: { errors } } = consultation.form;
  const categoryId = useWatch({ control, name: "category" });
  const category = e3Catalogue.find((area) => area.id === categoryId);
  const services = category?.services ?? [];

  return (
    <div className="cf__topics">
      <SelectField id={`${uid}-category`} label="Service category" error={errors.category?.message}
        registration={register("category", { onChange: () => {
          setValue("service", "", { shouldDirty: true });
          clearErrors("service");
        } })}>
        <option value="">{noCategoryLabel}</option>
        {e3Catalogue.map((area) => <option key={area.id} value={area.id}>{area.name}</option>)}
      </SelectField>
      {services.length > 1 && (
        <SelectField id={`${uid}-service`} label="Service (optional)" error={errors.service?.message}
          registration={register("service")}>
          <option value="">No specific service</option>
          {services.map((item) => <option key={item.slug} value={item.slug}>{item.title}</option>)}
        </SelectField>
      )}
    </div>
  );
}
