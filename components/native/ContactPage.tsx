// Contact: the form is the page. A working form (stored in the site's own
// database, answered within two working days), what to write, and the honest
// limits — then the approved sections.
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { RichText, Section } from "./Section";
import ContactForm from "./ContactForm";
import { uiStringsFor } from "../../lib/ui-strings";

export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const s = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <section className="page-head container">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lede"><RichText text={content.heroText} /></p> : null}
        </section>

        <div className="contact-grid container">
          <div className="contact-form-col">
            <ContactForm s={s} />
          </div>
        </div>

        <article>
          <div className="sections">
            {(content.sections ?? []).map((section) => (
              <Section key={section.id} section={section} />
            ))}
          </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
