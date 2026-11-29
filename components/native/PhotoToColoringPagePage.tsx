import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { SectionList } from "./PageBody";
import type { SectionLike } from "./PageBody";
import { PhotoToLineArtTool } from "./PhotoToLineArtTool";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

export function PhotoToColoringPagePage({
  content,
  config,
  path,
}: {
  content: PageContent;
  config: SiteConfig;
  path?: string;
}) {
  const s = uiStringsFor(config.language);
  const route = path ?? "/photo-to-coloring-page/";
  return (
    <div className="site-page">
      <SiteHeader config={config} path={route} />
      <main id="main" className="photo-main">
        {/* The tracing engine loads from this site's own origin; start the fetch early. */}
        <link rel="preload" as="script" href="/runtime/opencvjs/opencv.js" />
        <section className="hero hero-photo">
          <h1>{content.h1}</h1>
          <p className="lede">{content.heroText}</p>
          <div className="tool-full">
            <PhotoToLineArtTool strings={s} />
          </div>
        </section>
        {content.faq?.length ? (
          <section className="faq-section" aria-labelledby="photo-faq-title">
            <h2 id="photo-faq-title">{s.home.faqTitle}</h2>
            <dl className="faq-list">
              {content.faq.map((f) => (
                <div key={f.question} className="faq-item">
                  <dt>{f.question}</dt>
                  <dd>{f.answer}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
        {content.sections?.length ? (
          <div className="page-sections">
            <SectionList sections={content.sections as ReadonlyArray<SectionLike>} />
          </div>
        ) : null}
      </main>
      <SiteFooter config={config} path={route} />
    </div>
  );
}

export default PhotoToColoringPagePage;
