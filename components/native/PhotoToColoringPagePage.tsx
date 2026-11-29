import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import { SectionList, renderInline, UpdatedLine } from "./PageBody";
import type { SectionLike } from "./PageBody";
import { PhotoToLineArtTool } from "./PhotoToLineArtTool";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

// The photo page: the converter is the first screen's whole job; the FAQ sits
// beside a real example of a photo that traces well, and the sections follow.
// One container holds the page so every block shares the same edges.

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
  const routePath = path ?? "/photo-to-coloring-page/";
  return (
    <div className="site-page">
      <SiteHeader config={config} path={routePath} />
      <main id="main" className="photo-main container">
        <link rel="preload" as="script" href="/runtime/opencvjs/opencv.js" />
        <section className="hero hero-photo">
          <h1>{content.h1}</h1>
          <p className="lede">{renderInline(content.heroText, "photo-lede")}</p>
          <div className="tool-full">
            <PhotoToLineArtTool strings={s} />
          </div>
        </section>
        {content.faq?.length ? (
          <section className="faq-section" aria-labelledby="photo-faq-title">
            <h2 id="photo-faq-title">{s.home.faqTitle}</h2>
            <div className="photo-faq-row">
              <dl className="faq-list faq-single">
                {content.faq.map((f, i) => (
                  <div key={f.question} className="faq-item">
                    <dt>{f.question}</dt>
                    <dd>{renderInline(f.answer, `photo-faq-${i}`)}</dd>
                  </div>
                ))}
              </dl>
              <figure className="section-figure faq-figure">
                <img
                  src="/images/pet-photo-example.png"
                  alt={s.photoTool.faqFigureAlt}
                  loading="lazy"
                  width={640}
                  height={480}
                />
                <figcaption>{s.photoTool.faqFigureCaption}</figcaption>
              </figure>
            </div>
            <UpdatedLine
              date={(content.schema as { dateModified?: string } | undefined)?.dateModified}
              label={s.legal.updatedLine}
            />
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

export default PhotoToColoringPagePage;
