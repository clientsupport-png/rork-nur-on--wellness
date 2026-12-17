import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useId, useMemo, useState, type BaseSyntheticEvent } from "react";
import { useForm, type Resolver, type UseFormReturn } from "react-hook-form";
import { z } from "zod";

import { usePreview } from "@/cms/public";
import type { InterestId } from "@/content/brand";
import { catalogue } from "@/content/catalogue";
import { trackPixel } from "@/lib/metaPixel";
import { submitConsultation, type RequestKind, type TimePreference } from "@/lib/submitConsultation";

export interface ConsultationValues {
  interest: InterestId;
  category: string;
  service: string;
  name: string;
  phone: string;
  email: string;
  time: TimePreference;
  message: string;
  whatsappUpdates: boolean;
}

export interface ConsultationOptions {
  /** `question` for a general message; a request to book otherwise. */
  kind?: RequestKind;
  /** Where the guest is reached on their phone number, email may be left empty. */
  emailOptional?: boolean;
  /** Whether "reach me on WhatsApp" starts ticked. */
  whatsappUpdates?: boolean;
}

/**
 * `idle`: nothing sent. `sending`: waiting for an answer. `sent`: the request was accepted and saved.
 * `unconnected`: nothing is set up to receive it, so nothing left the browser. `failed`: it was refused.
 */
export type ConsultationStatus = "idle" | "sending" | "sent" | "unconnected" | "failed";

export interface Consultation {
  form: UseFormReturn<ConsultationValues>;
  status: ConsultationStatus;
  submit: (event?: BaseSyntheticEvent) => Promise<void>;
  /** Clears the form after a request has been sent. */
  startOver: () => void;
  /** The `<form>` element's id. Controls rendered elsewhere on the page join it with `form={formId}`. */
  formId: string;
}

const EMAIL_INCOMPLETE = "That email address doesn't look complete.";
const PHONE_UNREACHABLE = "Please enter a phone number we can reach you on.";
const address = z.string().email();
const MESSAGE_LIMIT = 1200;

function selectionOf(values: { category: string; service: string; message: string }) {
  const category = catalogue.find((area) => area.id === values.category);
  const service = category?.services.find((item) => item.slug === values.service);
  // Store the exact labels with the request, using the same message field as the booking page.
  const context = [category && `Category: ${category.name}`, service && `Service: ${service.title}`].filter(Boolean).join("\n");
  const message = [context, values.message].filter(Boolean).join("\n\n");
  return { category, service, message };
}

/** The same limits the database enforces, so a request that passes here is accepted there. */
function schemaFor(emailOptional: boolean, messageRequired: boolean) {
  const message = z.string().trim().max(MESSAGE_LIMIT, "Please keep your message to 1,200 characters or fewer.");
  return z.object({
    interest: z.enum(["move", "pause", "expert-care", "longevity", "unsure"]),
    category: z.string(),
    service: z.string(),
    name: z
      .string()
      .trim()
      .min(2, "Please tell us your name.")
      .max(120, "Please keep your name under 120 characters."),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9][0-9\s().-]{6,18}$/, PHONE_UNREACHABLE)
      .refine((value) => value.replace(/\D/g, "").length >= 7, PHONE_UNREACHABLE),
    email: emailOptional
      ? z
          .string()
          .trim()
          .max(254, EMAIL_INCOMPLETE)
          .refine((value) => value === "" || address.safeParse(value).success, EMAIL_INCOMPLETE)
      : z.string().trim().min(1, "Please enter your email address.").max(254, EMAIL_INCOMPLETE).email(EMAIL_INCOMPLETE),
    time: z.enum(["morning", "afternoon", "evening", "flexible"]),
    // A question with nothing written is not a question; a booking may leave the message empty.
    message: messageRequired ? message.min(1, "Please write your question.") : message,
    whatsappUpdates: z.boolean(),
  }).superRefine((values, ctx) => {
    const selection = selectionOf({ category: values.category, service: values.service, message: values.message });
    if (values.category && !selection.category) {
      ctx.addIssue({ code: "custom", path: ["category"], message: "Please choose a category from the list." });
    } else if (values.service && !selection.service) {
      ctx.addIssue({ code: "custom", path: ["service"], message: "Please choose a service in this category." });
    }
    if (values.message.length <= MESSAGE_LIMIT && selection.message.length > MESSAGE_LIMIT) {
      ctx.addIssue({ code: "custom", path: ["message"], message: "Please shorten your message so we can include your selection." });
    }
  });
}

/**
 * One request to the lounge: its fields, validation and delivery.
 * The interest doors and the fields can live in different parts of the page and still be one form.
 */
export function useConsultation(defaultInterest: InterestId = "unsure", options: ConsultationOptions = {}): Consultation {
  const { kind = "consultation", emailOptional = false, whatsappUpdates = false } = options;
  const preview = usePreview();
  const formId = useId();
  const [status, setStatus] = useState<ConsultationStatus>("idle");
  const schema = useMemo(() => schemaFor(emailOptional, kind === "question"), [emailOptional, kind]);

  const form = useForm<ConsultationValues>({
    // The project compiles without `strict`, which blurs zod's inferred types; the shape is declared above.
    resolver: zodResolver(schema) as unknown as Resolver<ConsultationValues>,
    defaultValues: {
      interest: defaultInterest,
      category: "",
      service: "",
      name: "",
      phone: "",
      email: "",
      time: "flexible",
      message: "",
      whatsappUpdates,
    },
    mode: "onTouched",
  });

  const { handleSubmit, reset } = form;

  const submit = useCallback(
    (event?: BaseSyntheticEvent) =>
      handleSubmit(async (values) => {
        if (preview) { setStatus("unconnected"); return; }
        setStatus("sending");
        const booking = kind === "consultation";
        const selection = selectionOf(values);
        const result = await submitConsultation({
          kind,
          interest: selection.category?.door ?? (booking ? values.interest : undefined),
          time: booking ? values.time : undefined,
          name: values.name,
          phone: values.phone,
          email: values.email === "" ? undefined : values.email,
          message: selection.message || undefined,
          whatsappUpdates: values.whatsappUpdates,
          page: window.location.pathname,
        });
        if (result.status === "sent") {
          // Only requests the lounge actually received count for ads.
          trackPixel(booking ? "Lead" : "Contact", {
            content_category: selection.category?.name ?? "Not sure yet",
            content_name: selection.service?.title,
          });
        }
        setStatus(result.status);
      })(event),
    [handleSubmit, preview, kind],
  );

  const startOver = useCallback(() => {
    reset();
    setStatus("idle");
  }, [reset]);

  return { form, status, submit, startOver, formId };
}
