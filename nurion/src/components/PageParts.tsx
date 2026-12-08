import { useEffect, useRef, type ReactNode } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

import { useContent, usePreview } from "@/cms/public";
import { CLINICIAN_LED } from "@/content/catalogue";
import type { CardItem, Fact, Faq, RowItem } from "@/content/pages";
import { prefersReducedMotion } from "@/lib/env";
import { cn } from "@/lib/utils";

/** Marks a detail the studio has not confirmed yet. Always paired with a PendingNote on the same page. */
export function Dagger() {
  return <span className="dagger"> †</span>;
}

export function PendingNote({ className }: { className?: string }) {
  const { pending } = useContent("notices");
  return <p className={cn("pg-pending t-note", className)}>{`† ${pending}`}</p>;
}

export function Flags({ items }: { items?: readonly string[] }) {
  if (!items?.length) return null;
  return (
    <span className="pg-flags">
      {items.map((flag) => (
        <span className="pg-flag" key={flag} data-kind={flag === CLINICIAN_LED ? "clinician" : undefined}>{flag}</span>
      ))}
    </span>
  );
}

/** Where this page sits. The last entry is the page itself, so it is not a link. */
export function Crumbs({ items }: { items: readonly { label: string; href?: string }[] }) {
  return (
    <nav className="pg-crumbs t-label" aria-label="Breadcrumb">
      <ol role="list">
        {items.map((item) => (
          <li key={item.label} aria-current={item.href ? undefined : "page"}>
            {item.href ? <a href={item.href}>{item.label}</a> : item.label}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Short lines, one under another. */
export function List({ items }: { items: readonly string[] }) {
  return (
    <ul className="pg-list">
      {items.map((item) => <li className="pg-copy t-body" key={item}>{item}</li>)}
    </ul>
  );
}

interface PageHeadProps {
  id: string;
  title: string;
  label?: string;
  lead?: string;
  size?: "l" | "m";
  crumbs?: ReactNode;
  flags?: readonly string[];
  /** A picture beside the words. Without one the words stand alone. */
  aside?: ReactNode;
  /** Content below the opening that needs both page edges, rather than the copy measure. */
  below?: ReactNode;
  children?: ReactNode;
}

/** The opening of a page: its name, its one line, and whatever the reader can do first. */
export function PageHead({ id, title, label, lead, size = "l", crumbs, flags, aside, below, children }: PageHeadProps) {
  return (
    <section className="pg-head is-opaque" data-scene="daylight" aria-labelledby={id}>
      <div className="wrap pg-head__grid" data-split={aside ? "true" : undefined}>
        <div className="pg-head__copy">
          {crumbs}
          {label ? <p className="t-label">{label}</p> : null}
          <Flags items={flags} />
          <h1 id={id} className={size === "m" ? "title title--m" : "title title--l"}>{title}</h1>
          {lead ? <p className="pg-head__lead pg-copy t-body">{lead}</p> : null}
          {children}
        </div>
        {aside ? <div className="pg-head__aside">{aside}</div> : null}
        {below ? <div className="pg-head__below">{below}</div> : null}
      </div>
    </section>
  );
}

interface BandProps {
  id: string;
  title: string;
  label?: string;
  lead?: string;
  children?: ReactNode;
}

/** One titled part of a page, on the same content edges as the homepage's sections. */
export function Band({ id, title, label, lead, children }: BandProps) {
  return (
    <section className="is-opaque" data-scene="daylight" aria-labelledby={id}>
      <div className="wrap">
        <header className="pg-band__head">
          {label ? <p className="t-label">{label}</p> : null}
          <h2 id={id} className="title title--m">{title}</h2>
          {lead ? <p className="pg-copy t-body">{lead}</p> : null}
        </header>
        {children}
      </div>
    </section>
  );
}

/** A page's last word, centred, with its buttons. */
export function Closing({ id, title, label, children }: Omit<BandProps, "lead">) {
  return (
    <section className="is-opaque" data-scene="daylight" aria-labelledby={id}>
      <div className="wrap pg-close__inner">
        {label ? <p className="t-label">{label}</p> : null}
        <h2 id={id} className="title title--m">{title}</h2>
        {children}
      </div>
    </section>
  );
}

export function Rows({ items }: { items: readonly RowItem[] }) {
  return (
    <ol className="pg-rows" role="list">
      {items.map((item) => (
        <li className="pg-rows__row" key={`${item.mark} ${item.title}`}>
          <span className="pg-rows__mark t-label">{item.mark}</span>
          <h3 className="pg-rows__title title title--s">{item.title}</h3>
          {item.detail ? <p className="pg-rows__detail pg-copy t-body">{item.detail}</p> : null}
        </li>
      ))}
    </ol>
  );
}

/** Questions that open to their answers. One without a confirmed answer is listed, marked, and stays closed. */
export function Faqs({ items }: { items: readonly Faq[] }) {
  return (
    <div className="pg-faq">
      {items.map((item) => (item.a ? (
        <details className="pg-faq__item" key={item.q}>
          <summary className="pg-faq__q">
            <span>{item.q}{item.pending ? <Dagger /> : null}</span>
          </summary>
          <p className="pg-faq__a pg-copy t-body">{item.a}</p>
        </details>
      ) : (
        <p className="pg-faq__item pg-faq__q" data-pending="true" key={item.q}>
          <span>{item.q}<Dagger /></span>
        </p>
      )))}
    </div>
  );
}

export function Facts({ items }: { items: readonly Fact[] }) {
  return (
    <dl className="pg-facts">
      {items.map((fact) => (
        <div className="pg-facts__row" key={fact.term} data-pending={fact.pending && !fact.value ? "true" : undefined}>
          <dt className="t-label">{fact.term}</dt>
          <dd className="pg-facts__value">
            {fact.href && fact.value ? <a className="pg-link" href={fact.href}>{fact.value}</a> : fact.value ?? "To be confirmed"}
            {fact.pending ? <Dagger /> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Links drawn as cards: a service, a door, a note. The whole card is the link. */
export function Cards({ items }: { items: readonly CardItem[] }) {
  return (
    <ul className="pg-cards" role="list">
      {items.map((item) => (
        <li key={`${item.href} ${item.title}`}>
          <a className="pg-card" href={item.href}>
            {item.label ? <span className="t-label">{item.label}</span> : null}
            <span className="pg-card__title">{item.title}</span>
            <Flags items={item.flags} />
            {item.line ? <span className="pg-card__line">{item.line}</span> : null}
            <span className="pg-card__action" aria-hidden="true">{item.action ? `${item.action} →` : "→"}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="pg-actions">{children}</div>;
}

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  type?: "text" | "tel" | "email";
  autoComplete?: string;
  inputMode?: "text" | "tel" | "email";
  placeholder?: string;
  required?: boolean;
  /** Draws a text area of this many rows instead of a single line. */
  rows?: number;
  registration: UseFormRegisterReturn;
}

/** One labelled field, drawn exactly as the homepage's consultation form draws its own. */
export function Field({ id, label, error, type = "text", autoComplete, inputMode, placeholder, required = true, rows, registration }: FieldProps) {
  const errorId = `${id}-error`;
  const invalid = error === undefined ? undefined : true;
  const describedBy = error === undefined ? undefined : errorId;
  return (
    <div className="field" data-invalid={error === undefined ? undefined : "true"}>
      <label className="field__label t-label" htmlFor={id}>{label}</label>
      {rows ? (
        <textarea {...registration} id={id} className="field__input" rows={rows} required={required}
          aria-invalid={invalid} aria-describedby={describedBy} />
      ) : (
        <input {...registration} id={id} className="field__input" type={type} autoComplete={autoComplete}
          inputMode={inputMode} placeholder={placeholder} required={required}
          aria-invalid={invalid} aria-describedby={describedBy} />
      )}
      {error === undefined ? null : <p id={errorId} className="field__error">{error}</p>}
    </div>
  );
}

/** What happened to a request that did not go through. Scrolled into view, since it appears under the button. */
export function SendStatus({ status }: { status: string }) {
  const preview = usePreview();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status !== "unconnected" && status !== "failed") return;
    ref.current?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [status]);

  return (
    <div ref={ref} className="cf__status" role="status">
      {status === "unconnected" ? (
        <p>{preview ? "Not sent — this is a private preview. Your details haven’t left this page." : "Not sent — this form isn't connected yet. Your details haven't left this page."}</p>
      ) : null}
      {status === "failed" ? <p>We couldn't send your request. Please check your connection and try again.</p> : null}
    </div>
  );
}
