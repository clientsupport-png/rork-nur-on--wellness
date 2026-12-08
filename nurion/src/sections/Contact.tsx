import { ConsultationFields } from "@/components/consultation/ConsultationFields";
import { ServiceCategoryFields } from "@/components/consultation/ServiceCategoryFields";
import { useConsultation } from "@/components/consultation/useConsultation";
import { Picture } from "@/components/Picture";
import { useContent } from "@/cms/public";
import { contactImage } from "@/content/imagery";
import { E3Reveal } from "@/edition3/components/E3Reveal";
import { E3ScatterHeading } from "@/edition3/components/E3ScatterHeading";
import { E3ScrambleText } from "@/edition3/components/E3ScrambleText";
import { CONTACT_FORM_ID, contactInterest } from "@/lib/contactLink";

export function Contact() {
  const conversation = useContent("contact");
  const consultation = useConsultation(contactInterest(window.location.search));
  return (
    <section id="contact" className="contact is-opaque" data-scene="daylight" aria-labelledby="contact-title">
      <div className="wrap">
        <header className="contact__head">
          <p className="t-label">
            <E3ScrambleText text="Contact" trigger="view" replayOnHover duration={640} />
          </p>
          <E3ScatterHeading
            as="h2"
            id="contact-title"
            className="contact__title title title--m"
            text={conversation.title.join(" ")}
            mode="scroll"
            scale={0.86}
          />
          <E3Reveal delay={70}>
            <p className="contact__line t-serif it">{conversation.line}</p>
          </E3Reveal>
        </header>
        <div className="contact__main">
          <E3Reveal variant="veil" className="contact__pic">
            <Picture
              className="contact__pic"
              image={contactImage}
              slot={conversation.image}
              ratio="2 / 3"
              sizes="(min-width: 1100px) 336px, (min-width: 760px) 33vw, 272px"
              drift={0}
            />
          </E3Reveal>
          <div id={CONTACT_FORM_ID} className="contact__form" role="group" aria-label="Consultation form" tabIndex={-1}>
            <ConsultationFields
              consultation={consultation}
              messageRows={2}
              openingFields={<ServiceCategoryFields consultation={consultation} noCategoryLabel="Not sure yet" />}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
