import { useEffect, useId, useRef, type FormEvent, type ReactNode } from "react";
import { useWatch, type UseFormRegisterReturn } from "react-hook-form";

import { useContent, usePreview } from "@/cms/public";
import { careNotice } from "@/content/brand";
import { prefersReducedMotion } from "@/lib/env";
import type { TimePreference } from "@/lib/submitConsultation";
import { cn } from "@/lib/utils";

import { Button } from "../Button";

import type { Consultation } from "./useConsultation";

interface ConsultationFieldsProps {
  consultation: Consultation;
  /** Where the interest doors stand, when they are elsewhere on the page. Adds a summary with a way back. */
  doorsHref?: string;
  className?: string;
  messageRows?: number;
  openingFields?: ReactNode;
}

const TIMES: { id: TimePreference; label: string }[] = [
  { id: "morning", label: "Morning" },
  { id: "afternoon", label: "Afternoon" },
  { id: "evening", label: "Evening" },
  { id: "flexible", label: "Flexible" },
];

interface TextFieldProps {
  id: string;
  label: string;
  error?: string;
  type?: "text" | "tel" | "email";
  autoComplete: string;
  inputMode?: "text" | "tel" | "email";
  registration: UseFormRegisterReturn;
}

function TextField({ id, label, error, type = "text", autoComplete, inputMode, registration }: TextFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className="field" data-invalid={error === undefined ? undefined : "true"}>
      <label className="field__label t-label" htmlFor={id}>
        {label}
      </label>
      <input
        {...registration}
        id={id}
        className="field__input"
        type={type}
        autoComplete={autoComplete}
        inputMode={inputMode}
        required
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={error === undefined ? undefined : errorId}
      />
      {error === undefined ? null : (
        <p id={errorId} className="field__error">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * The consultation request's fields, its delivery status and its confirmation.
 * The confirmation only ever appears after the endpoint has accepted the request.
 */
export function ConsultationFields({ consultation, doorsHref, className, messageRows = 3, openingFields }: ConsultationFieldsProps) {
  const { doors } = useContent('gateways');
  const preview = usePreview();
  const { form, status, submit, startOver, formId } = consultation;
  const {
    register,
    control,
    setFocus,
    formState: { errors },
  } = form;

  const uid = useId();
  const interest = useWatch({ control, name: "interest" });
  const interestLabel = doors.find((door) => door.id === interest)?.name ?? "Not sure yet";

  const sent = status === "sent";
  const busy = status === "sending";
  const sentTitleRef = useRef<HTMLHeadingElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);

  useEffect(() => {
    if (sent) sentTitleRef.current?.focus();
  }, [sent]);

  // The answer to pressing the button appears beneath it, which may be past the foot of the screen.
  useEffect(() => {
    if (status !== "unconnected" && status !== "failed") return;
    statusRef.current?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [status]);

  useEffect(() => {
    if (status !== "idle" || !refocus.current) return;
    refocus.current = false;
    setFocus("name");
  }, [status, setFocus]);

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    if (busy) {
      event.preventDefault();
      return;
    }
    void submit(event);
  };

  const again = (): void => {
    refocus.current = true;
    startOver();
  };

  const timeField = register("time");
  const messageId = `${uid}-message`;
  const messageError = errors.message?.message;

  return (
    <div className={cn("cf", className)} data-sent={sent}>
      <form id={formId} className="cf__form" noValidate onSubmit={onSubmit} aria-hidden={sent ? true : undefined}>
        {doorsHref === undefined ? null : (
          <p className="cf__interest">
            <span className="cf__interest-label t-label">Area of interest</span>
            <span className="cf__interest-value t-display">{interestLabel}</span>
            <a className="cf__change" href={doorsHref}>
              Change
            </a>
          </p>
        )}

        {openingFields}
        <TextField
          id={`${uid}-name`}
          label="Name"
          autoComplete="name"
          error={errors.name?.message}
          registration={register("name")}
        />
        <TextField
          id={`${uid}-phone`}
          label="Phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          error={errors.phone?.message}
          registration={register("phone")}
        />
        <TextField
          id={`${uid}-email`}
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          error={errors.email?.message}
          registration={register("email")}
        />

        <fieldset className="cf__time">
          <legend className="field__label t-label">Preferred time</legend>
          <div className="cf__chips">
            {TIMES.map((time) => (
              <label key={time.id} className="chip">
                <input {...timeField} className="chip__input sr-only" type="radio" value={time.id} />
                <span className="chip__face">{time.label}</span>
              </label>
            ))}
          </div>
          <p className="cf__hint">We'll confirm what's available when we reply.</p>
        </fieldset>

        <div className="field" data-invalid={messageError === undefined ? undefined : "true"}>
          <label className="field__label t-label" htmlFor={messageId}>
            Message (optional)
          </label>
          <textarea
            {...register("message")}
            id={messageId}
            className="field__input"
            rows={messageRows}
            aria-invalid={messageError === undefined ? undefined : true}
            aria-describedby={messageError === undefined ? undefined : `${messageId}-error`}
          />
          {messageError === undefined ? null : (
            <p id={`${messageId}-error`} className="field__error">
              {messageError}
            </p>
          )}
        </div>

        <div className="cf__submit">
          <Button type="submit" tone="auto" className={busy ? "is-busy" : undefined}>
            {busy ? "Sending…" : "Request a consultation"}
          </Button>
          <div ref={statusRef} className="cf__status" role="status">
            {status === "unconnected" ? (
              <p>{preview ? 'Not sent — this is a private preview. Your details haven’t left this page.' : "Not sent — this form isn't connected yet. Your details haven't left this page."}</p>
            ) : null}
            {status === "failed" ? (
              <p>We couldn't send your request. Please check your connection and try again.</p>
            ) : null}
          </div>
        </div>

        <p className="cf__notice">{careNotice}</p>
      </form>

      <div className="cf__sent" hidden={!sent}>
        <div className="cf__sent-inner">
          <h3 ref={sentTitleRef} tabIndex={-1} className="cf__sent-title title title--s">
            Your request has been sent.
          </h3>
          <p className="t-body">We'll reply to arrange a time.</p>
          <Button variant="line" tone="auto" arrow="none" onClick={again}>
            Send another request
          </Button>
        </div>
      </div>
    </div>
  );
}
