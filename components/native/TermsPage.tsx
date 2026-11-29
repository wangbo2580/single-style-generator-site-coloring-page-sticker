// Terms of Service: the rules, set as numbered blocks a reader can cite —
// each term in its own bounded block with the rule text beside the heading.
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { RichText } from "./Section";

export default function TermsPage({ route, content, config }: NativeRouteProps) {
  const sections = content.sections ?? [];
  return (
    <>
      <SiteHeader config={config} path={route.path} />
      <main id="main">
        <section className="page-head container">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="lede">{content.heroText}</p> : null}
        </section>

        <article className="container-narrow">
          <div className="terms-blocks">
            {sections.map((section, i) => (
              <section key={section.id} id={section.id} className="term-block">
                <h2>
                  <span className="term-num" aria-hidden="true">
                    {i + 1}.
                  </span>{" "}
                  {section.title}
                </h2>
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
