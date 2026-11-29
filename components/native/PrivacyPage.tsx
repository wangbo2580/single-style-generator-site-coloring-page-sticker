// Privacy Policy: a legal document laid out for scanning — a short "on this
// page" index beside the running text, so a parent can jump straight to what
// is collected or how to delete it.
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { RichText } from "./Section";

export default function PrivacyPage({ route, content, config }: NativeRouteProps) {
  const sections = content.sections ?? [];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <section className="page-head container">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lede"><RichText text={content.heroText} /></p> : null}
        </section>

        <article className="legal-grid container">
          <nav className="legal-toc" aria-label="On this page">
            <h2>On this page</h2>
            <ol>
              {sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.title}</a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="legal-body">
            {sections.map((section) => (
              <section key={section.id} id={section.id} className="legal-block">
                <h2>{section.title}</h2>
                {section.body ? (
                  <p>
                    <RichText text={section.body} />
                  </p>
                ) : null}
                {section.items?.length ? (
                  <ul className="doc-list">
                    {section.items.map((item) => (
                      <li key={item.title ?? item.body}>
                        {item.title ? <strong>{item.title}</strong> : null}
                        {item.title && item.body ? " — " : ""}
                        {item.body ? <RichText text={item.body} /> : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
