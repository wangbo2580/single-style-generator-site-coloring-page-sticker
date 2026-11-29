import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { TextToColoringTool } from "./TextToColoringTool";
import { SectionList, renderInline } from "./PageBody";
import type { SectionLike } from "./PageBody";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

// The home page: h1 + lede, the text tool as the first screen's working
// centre, the drawing-tips aside beside it, then the page's approved sections
// in their given order.

export function HomePage({
  content,
  config,
  path,
}: {
  content: PageContent;
  config: SiteConfig;
  path?: string;
}) {
  const s = uiStringsFor(config.language);
  const routePath = path ?? "/";
  return (
    <div className="site-page">
      <SiteHeader config={config} path={routePath} />
      <main id="main" className="home-main">
        <section className="hero">
          <h1>{content.h1}</h1>
          <p className="lede">{content.heroText}</p>
          <div className="hero-grid">
            <div className="tool-col">
              <TextToColoringTool strings={s} />
              <div className="hero-ctas">
                {content.ctas.map((c, i) =>
                  i === 0 ? (
                    <a key={c.href} className="btn-secondary" href={c.href}>
                      {c.label}
                    </a>
                  ) : (
                    <a key={c.href} className="quiet-link" href={c.href}>
                      {c.label}
                    </a>
                  ),
                )}
              </div>
            </div>
            <aside className="example-aside" aria-label={s.textTool.examplesLabel}>
              <div className="aside-card">
                <h2>{s.textTool.examplesLabel}</h2>
                <ul className="aside-tips">
                  <li>{s.home.tipScene}</li>
                  <li>{s.home.tipLineArt}</li>
                  <li>
                    {s.home.tipPhotoLead}{" "}
                    <a href="/photo-to-coloring-page/">{s.home.tipPhotoLink}</a>{" "}
                    {s.home.tipPhotoTail}
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        </section>
        {content.faq?.length ? (
          <section className="faq-section" aria-labelledby="home-faq-title">
            <h2 id="home-faq-title">{s.home.faqTitle}</h2>
            <div className="faq-list">
              {content.faq.map((f) => (
                <div key={f.question} className="faq-item">
                  <h3>{f.question}</h3>
                  <p>{renderInline(f.answer, "faq-a")}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}
        {content.sections?.length ? (
          <div className="page-sections">
            <SectionList sections={content.sections as ReadonlyArray<SectionLike>} />
          </div>
        ) : null}
      </main>
      <SiteFooter config={config} path={routePath} />
    </div>
  );
}

export default HomePage;
