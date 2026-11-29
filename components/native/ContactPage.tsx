import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { SectionList } from "./PageBody";
import { ContactForm } from "./ContactForm";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

// The contact page: the form is the first thing the eye lands on, with what
// happens next beside it and the approved sections below.

export function ContactPage({ content, config, path }: { content: PageContent; config: SiteConfig; path?: string }) {
  const s = uiStringsFor(config.language);
  const route = path ?? "/contact/";
  return (
    <div className="site-page">
      <SiteHeader config={config} path={route} />
      <main id="main">
        <div className="container">
          <section className="section contact-hero">
            <h1>{content.h1}</h1>
            <p className="hero-lede">{content.heroText}</p>
          </section>
          <div className="contact-grid">
            <ContactForm strings={s} />
            <aside className="outline-card contact-aside">
              <h2>{s.contact.asideTitle}</h2>
              <p>{s.contact.asideBody}</p>
              <p>
                <a className="quiet-link" href="/photo-to-coloring-page/">
                  {s.contact.toolLink}
                </a>
              </p>
            </aside>
          </div>
          <SectionList sections={content.sections ?? []} />
        </div>
      </main>
      <SiteFooter config={config} path={route} />
    </div>
  );
}
