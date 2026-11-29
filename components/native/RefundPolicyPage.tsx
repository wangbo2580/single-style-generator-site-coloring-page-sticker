// Refund Policy: what happens to a payment, written as the steps a buyer
// follows, with the request action first — a refund question starts at the
// contact form.
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { RichText } from "./Section";
import { uiStringsFor } from "../../lib/ui-strings";

export default function RefundPolicyPage({ route, content, config }: NativeRouteProps) {
  const s = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const cta = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <section className="page-head container">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lede"><RichText text={content.heroText} /></p> : null}
        </section>

        <article>
          <div className="refund-cta container">
          <div className="refund-card">
            <h2>{s.refund.cardTitle}</h2>
            <p>{s.refund.cardBody}</p>
            <a className="btn-primary" href={cta?.href ?? "/contact/"}>
              {cta?.label ?? "Contact us about a refund"}
            </a>
          </div>
        </div>

        <div className="container-narrow">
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
        </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
