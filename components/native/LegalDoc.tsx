import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { renderInline } from "./PageBody";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

// Shared presentational doc for the legal pages: one reading column, an
// anchor list on the long pages, the update date beside the h1. Each legal
// page keeps its own component file and its own props.

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function paragraphs(body: string): string[] {
  return body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function LegalDoc({
  content,
  config,
  path,
  anchors = false,
}: {
  content: PageContent;
  config: SiteConfig;
  path?: string;
  anchors?: boolean;
}) {
  const s = uiStringsFor(config.language);
  const route = path ?? "/";
  const updated = (content.schema as { dateModified?: string } | undefined)?.dateModified;
  const sections = content.sections ?? [];
  const showToc = anchors && sections.length > 3;
  return (
    <div className="site-page">
      <SiteHeader config={config} path={route} />
      <main id="main">
        <div className="container">
          <article className="legal">
          <section className="section legal-hero">
            <h1>{content.h1}</h1>
            <p className="hero-lede">{renderInline(content.heroText, "legal-lede")}</p>
            {updated ? (
              <p className="legal-meta">
                {s.legal.updatedLine}{" "}
                <time dateTime={updated}>{formatDate(updated)}</time>
              </p>
            ) : null}
          </section>
          {showToc ? (
            <nav className="legal-toc" aria-label={s.legal.onThisPage}>
              <h2 className="toc-title">{s.legal.onThisPage}</h2>
              <ul>
                {sections.map((sec) => (
                  <li key={sec.id}>
                    <a className="quiet-link" href={`#${sec.id}`}>
                      {sec.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          {sections.map((sec) => (
            <section id={sec.id} className="section legal-section" key={sec.id}>
              <h2>{sec.title}</h2>
              {paragraphs(sec.body).map((p, i) => (
                <p key={i}>{renderInline(p, `${sec.id}-p${i}`)}</p>
              ))}
              {sec.items ? (
                <ul className="item-list">
                  {sec.items.map((item, i) => (
                    <li key={i}>
                      <strong>{item.title}</strong> {renderInline(item.body ?? "", `${sec.id}-li${i}`)}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
          <section className="section legal-back">
            <p className="legal-back-links">
              <a className="quiet-link" href="/">
                {s.legal.backTool}
              </a>
              <a className="quiet-link" href="/contact/">
                {s.legal.contactLink}
              </a>
            </p>
          </section>
          </article>
        </div>
      </main>
      <SiteFooter config={config} path={route} />
    </div>
  );
}
