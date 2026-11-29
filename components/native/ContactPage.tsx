import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { SectionList, renderInline } from "./PageBody";
import type { SectionLike } from "./PageBody";
import { ContactForm } from "./ContactForm";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

// The contact page: what to expect and what to include lead, the form sits
// centred below them, and the reference sections follow. No side-by-side grid
// that leaves a half-empty column.

export function ContactPage({
  content,
  config,
  path,
}: {
  content: PageContent;
  config: SiteConfig;
  path?: string;
}) {
  const s = uiStringsFor(config.language);
  const routePath = path ?? "/contact/";
  return (
    <div className="site-page">
      <SiteHeader config={config} path={routePath} />
      <main id="main">
        <div className="container">
          <section className="section contact-hero">
            <h1>{content.h1}</h1>
            <p className="hero-lede">{renderInline(content.heroText, "contact-lede")}</p>
          </section>
          <div className="contact-info-row">
            <div className="outline-card contact-info-card">
              <h2>{s.contact.asideTitle}</h2>
              <p>{s.contact.asideBody}</p>
            </div>
            <div className="outline-card contact-info-card">
              <h2>{s.contact.includeTitle}</h2>
              <p>{s.contact.includeBody}</p>
            </div>
            <div className="outline-card contact-info-card">
              <h2>{s.contact.linksTitle}</h2>
              <ul className="contact-links">
                <li>
                  <a className="quiet-link" href="/photo-to-coloring-page/">
                    {s.contact.toolLink}
                  </a>
                </li>
                <li>
                  <a className="quiet-link" href="/refund-policy/">
                    {s.contact.refundLead}
                  </a>
                </li>
                <li>
                  <a className="quiet-link" href="/account/">
                    {s.contact.accountLead}
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="contact-form-wrap">
            <ContactForm strings={s} />
          </div>
          {content.sections?.length ? (
            <SectionList sections={content.sections as ReadonlyArray<SectionLike>} />
          ) : null}
        </div>
      </main>
      <SiteFooter config={config} path={routePath} />
    </div>
  );
}

export default ContactPage;
